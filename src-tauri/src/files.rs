//! Writing files so a crash or a full disk never leaves half a file behind.

use crate::error::AppError;
use std::fs;
use std::io::Write;
use std::path::Path;
use std::sync::atomic::{AtomicU64, Ordering};

/// Numbers each write, so parallel writes (Tauri runs commands on several threads) never share a temporary file.
static WRITES: AtomicU64 = AtomicU64::new(0);

/// Writes `contents` to `path` atomically: into a temporary file in the same folder, flushed to disk, then renamed over
/// the target (on Windows `fs::rename` replaces an existing file in one step). Readers see the old file or the new one,
/// never a mix. Creates the folder if needed.
///
/// ```
/// let dir = std::env::temp_dir().join(format!("ts-doc-{}", std::process::id()));
/// let file = dir.join("color.ini");
/// theme_studio_lib::files::write_atomic(&file, b"[a]").unwrap();
/// assert_eq!(std::fs::read(&file).unwrap(), b"[a]");
/// std::fs::remove_dir_all(dir).unwrap();
/// ```
pub fn write_atomic(path: &Path, contents: &[u8]) -> Result<(), AppError> {
    let dir = path.parent().unwrap_or_else(|| Path::new("."));
    fs::create_dir_all(dir).map_err(|e| AppError::file(dir, &e))?;
    let name = path
        .file_name()
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_default();
    // Process id + write number: unique across Morphfy JS Atelier windows and across this process's threads.
    let temp = dir.join(format!(
        ".{name}.{}-{}.tmp",
        std::process::id(),
        WRITES.fetch_add(1, Ordering::Relaxed)
    ));
    let written = (|| {
        let mut file = fs::File::create(&temp)?;
        file.write_all(contents)?;
        file.sync_all()
    })();
    if let Err(e) = written {
        let _ = fs::remove_file(&temp);
        return Err(AppError::file(&temp, &e));
    }
    rename_over(&temp, path).map_err(|e| {
        let _ = fs::remove_file(&temp);
        AppError::file(path, &e)
    })
}

/// `fs::rename` over an existing file. On Windows, when another thread is replacing the same file at that very moment,
/// the system answers "access denied" for a few milliseconds; asking again a moment later works. A file that really is
/// locked (Spotify holding it) keeps refusing and is reported after about a tenth of a second.
fn rename_over(from: &Path, to: &Path) -> std::io::Result<()> {
    let mut tries = 0;
    loop {
        match fs::rename(from, to) {
            Err(e) if e.kind() == std::io::ErrorKind::PermissionDenied && tries < 50 => {
                tries += 1;
                std::thread::sleep(std::time::Duration::from_millis(2));
            }
            other => return other,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::error::ErrorKind;
    use std::path::PathBuf;

    /// A fresh temp folder per test (tests run in parallel).
    fn temp(test: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!("ts-files-{test}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        dir
    }

    #[test]
    fn creates_the_folder_and_writes_the_file() {
        let dir = temp("create");
        let file = dir.join("a").join("b").join("user.css");
        write_atomic(&file, b"body{}").unwrap();
        assert_eq!(fs::read_to_string(&file).unwrap(), "body{}");
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn replaces_an_existing_file_and_leaves_no_temporary_file() {
        let dir = temp("replace");
        let file = dir.join("color.ini");
        write_atomic(&file, b"old").unwrap();
        write_atomic(&file, b"new").unwrap();
        assert_eq!(fs::read_to_string(&file).unwrap(), "new");
        let names: Vec<String> = fs::read_dir(&dir)
            .unwrap()
            .map(|e| e.unwrap().file_name().to_string_lossy().into_owned())
            .collect();
        assert_eq!(names, ["color.ini"]);
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn a_failed_write_keeps_the_old_file_and_names_the_problem() {
        let dir = temp("fail");
        // 250 characters is a legal name, but the temporary name (with ".", the process id and ".tmp" added) is longer
        // than the 255 Windows allows, so creating the temporary file fails after the real file was written once.
        let name = format!("{}.ini", "c".repeat(246));
        let file = dir.join(&name);
        fs::create_dir_all(&dir).unwrap();
        fs::write(&file, "old").unwrap();
        let e = write_atomic(&file, b"new").unwrap_err();
        assert_eq!(e.kind, ErrorKind::FileIo);
        assert!(e.detail.contains(&format!(".{name}.")), "{}", e.detail);
        assert_eq!(fs::read_to_string(&file).unwrap(), "old");
        fs::remove_dir_all(dir).unwrap();
    }

    /// Tauri runs commands on parallel worker threads: two saves of one design at once must not share a temporary file.
    #[test]
    fn regression_parallel_writes_to_one_file_all_succeed_and_leave_one_whole_version() {
        let dir = temp("parallel");
        let file = dir.join("design.json");
        let versions: Vec<String> = (0..24)
            .map(|i| format!("{{\"v\":{i},\"pad\":\"{}\"}}", "x".repeat(20_000)))
            .collect();
        std::thread::scope(|scope| {
            for v in &versions {
                let file = &file;
                scope.spawn(move || {
                    for _ in 0..25 {
                        write_atomic(file, v.as_bytes()).unwrap();
                    }
                });
            }
        });
        assert!(versions.contains(&fs::read_to_string(&file).unwrap()));
        assert_eq!(
            fs::read_dir(&dir).unwrap().count(),
            1,
            "no temporary file may be left"
        );
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn a_failed_rename_removes_the_temporary_file() {
        let dir = temp("rename");
        // The target is a folder: the rename fails, and the temporary file must not be left behind.
        let target = dir.join("user.css");
        fs::create_dir_all(target.join("inside")).unwrap();
        let e = write_atomic(&target, b"x").unwrap_err();
        assert_eq!(e.kind, ErrorKind::FileIo);
        let names: Vec<String> = fs::read_dir(&dir)
            .unwrap()
            .map(|e| e.unwrap().file_name().to_string_lossy().into_owned())
            .collect();
        assert_eq!(names, ["user.css"]);
        fs::remove_dir_all(dir).unwrap();
    }
}
