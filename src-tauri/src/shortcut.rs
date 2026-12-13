//! A Spotify shortcut with the owner's icon (I-007 U-04).
//!
//! Windows takes a program's icon from the program itself, and Spotify's files may never be changed (ADR-0001), so the
//! running window's icon cannot be replaced. What Morphfy JS Atelier can do is make **its own** shortcut to Spotify, on the Desktop
//! and in the Start menu, with a different icon. Only those two files (named [`SHORTCUT_NAME`]) and the `.ico` next to the
//! app's data are ever created, changed or deleted; the owner's own Spotify shortcuts and `Spotify.exe` are never touched.
//!
//! The page draws the icon and hands over a PNG; an `.ico` file may hold a PNG as it is, so no image library is needed.
//! The shortcut file itself is made by Windows' own scripting (`WScript.Shell`), with every value passed through the
//! environment, never pasted into the script.

use crate::assets::{decode_base64, sha256_hex};
use crate::error::{AppError, ErrorKind};
use crate::files::write_atomic;
use crate::places::Places;
use std::ffi::OsString;
use std::path::{Path, PathBuf};

/// The file name of the shortcuts Morphfy JS Atelier makes; nothing else is ever deleted.
pub const SHORTCUT_NAME: &str = "Spotify (Morphfy JS Atelier).lnk";
/// What the shortcuts were called before the app was renamed (2026-12-12): ours too, so they are cleared away.
const OLD_SHORTCUT_NAMES: &[&str] = &["Spotify (Theme Studio).lnk", "Spotify (Morphfy JS).lnk"]; // OLD_SHORTCUT_NAME

/// Makes a shortcut file: `(shortcut, target, icon)`. The app uses [`make_with_windows`]; tests pass a recorder.
pub type MakeShortcut<'a> = &'a dyn Fn(&Path, &Path, &Path) -> Result<(), AppError>;

/// Wraps a PNG (square, at most 256 px) in an ICO file with one entry. Windows reads PNG inside ICO since Vista.
///
/// ```
/// let mut png = vec![0x89, b'P', b'N', b'G', 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, b'I', b'H', b'D', b'R'];
/// png.extend_from_slice(&[0, 0, 0, 64, 0, 0, 0, 64, 8, 6, 0, 0, 0]);
/// let ico = theme_studio_lib::shortcut::ico_from_png(&png).unwrap();
/// assert_eq!(&ico[..6], &[0, 0, 1, 0, 1, 0]);
/// assert_eq!(ico[6], 64);
/// ```
pub fn ico_from_png(png: &[u8]) -> Result<Vec<u8>, AppError> {
    let refuse = |why: &str| AppError::new(ErrorKind::Refused, why.to_owned());
    if png.len() < 24 || !png.starts_with(&[0x89, b'P', b'N', b'G', 0x0d, 0x0a, 0x1a, 0x0a]) {
        return Err(refuse("the icon picture is not a PNG"));
    }
    let side = |at: usize| u32::from_be_bytes([png[at], png[at + 1], png[at + 2], png[at + 3]]);
    let (width, height) = (side(16), side(20));
    if width == 0 || width != height || width > 256 {
        return Err(refuse(
            "the icon picture must be square and at most 256 pixels",
        ));
    }
    // 256 is written as 0 in the ICO directory.
    let dimension = if width == 256 { 0 } else { width as u8 };
    let mut ico = vec![0, 0, 1, 0, 1, 0, dimension, dimension, 0, 0, 1, 0, 32, 0];
    ico.extend_from_slice(&(png.len() as u32).to_le_bytes());
    ico.extend_from_slice(&22u32.to_le_bytes());
    ico.extend_from_slice(png);
    Ok(ico)
}

/// The folders the two shortcuts live in: the Desktop and the Start menu's Programs folder. With the test seam
/// `THEME_STUDIO_DATA_DIR` they are `Desktop` and `StartMenu` inside that folder.
pub fn shortcut_dirs(places: &Places, get: impl Fn(&str) -> Option<OsString>) -> Vec<PathBuf> {
    if get("THEME_STUDIO_DATA_DIR").is_some_and(|v| !v.is_empty()) {
        return vec![
            places.roaming.join("Desktop"),
            places.roaming.join("StartMenu"),
        ];
    }
    let home = get("USERPROFILE").map(PathBuf::from);
    // A Desktop that OneDrive looks after is not under the profile folder.
    let one_drive = get("OneDrive").map(|d| PathBuf::from(d).join("Desktop"));
    let desktop = match (home.map(|h| h.join("Desktop")), one_drive) {
        (Some(plain), _) if plain.is_dir() => Some(plain),
        (_, Some(cloud)) if cloud.is_dir() => Some(cloud),
        (plain, _) => plain,
    };
    let start_menu = places
        .roaming
        .join("Microsoft")
        .join("Windows")
        .join("Start Menu")
        .join("Programs");
    desktop.into_iter().chain([start_menu]).collect()
}

fn icon_dir(places: &Places) -> PathBuf {
    places.app_dir().join("shortcut")
}

/// Named after what is in it: Windows remembers an icon by its file name, so a new picture needs a new name, or the
/// Desktop goes on showing the old one.
fn ico_file(places: &Places, ico: &[u8]) -> PathBuf {
    icon_dir(places).join(format!("spotify-{}.ico", &sha256_hex(ico)[..16]))
}

/// The icon files in our own folder: the one in use, and any left from before.
fn icon_files(places: &Places) -> Vec<PathBuf> {
    let Ok(entries) = std::fs::read_dir(icon_dir(places)) else {
        return Vec::new();
    };
    entries
        .flatten()
        .map(|entry| entry.path())
        .filter(|path| path.extension().is_some_and(|e| e == "ico"))
        .collect()
}

/// True when Morphfy JS Atelier's own Spotify shortcut icon is in place.
pub fn is_active(places: &Places) -> bool {
    !icon_files(places).is_empty()
}

/// Makes the two shortcuts with the given icon (a PNG as base64). Spotify must be installed (the shortcut points at it).
pub fn set_icon(
    places: &Places,
    dirs: &[PathBuf],
    png_base64: &str,
    make: MakeShortcut,
) -> Result<(), AppError> {
    let png = decode_base64(png_base64)
        .ok_or_else(|| AppError::new(ErrorKind::Refused, "the icon picture is not valid base64"))?;
    let ico = ico_from_png(&png)?;
    let target = places.spotify_exe();
    if !target.is_file() {
        return Err(AppError::new(
            ErrorKind::Refused,
            "Spotify.exe was not found, so there is nothing to point a shortcut at",
        ));
    }
    let icon = ico_file(places, &ico);
    write_atomic(&icon, &ico)?;
    for dir in dirs {
        std::fs::create_dir_all(dir).map_err(|e| AppError::file(dir, &e))?;
        for old in OLD_SHORTCUT_NAMES {
            remove_if_there(&dir.join(old))?;
        }
        make(&dir.join(SHORTCUT_NAME), &target, &icon)?;
    }
    // Only now that no shortcut of ours points at them.
    for old in icon_files(places).into_iter().filter(|file| *file != icon) {
        remove_if_there(&old)?;
    }
    Ok(())
}

/// Takes Morphfy JS Atelier's shortcuts and icon away again: the owner's own Spotify shortcuts were never touched, so they are the
/// original. Nothing there is fine.
pub fn reset_icon(places: &Places, dirs: &[PathBuf]) -> Result<(), AppError> {
    for dir in dirs {
        remove_if_there(&dir.join(SHORTCUT_NAME))?;
        for old in OLD_SHORTCUT_NAMES {
            remove_if_there(&dir.join(old))?;
        }
    }
    for icon in icon_files(places) {
        remove_if_there(&icon)?;
    }
    Ok(())
}

/// Deletes a file of ours; one that is not there is fine.
fn remove_if_there(path: &Path) -> Result<(), AppError> {
    match std::fs::remove_file(path) {
        Err(e) if e.kind() != std::io::ErrorKind::NotFound => Err(AppError::file(path, &e)),
        _ => Ok(()),
    }
}

/// Makes a shortcut with Windows' scripting host. Paths travel in environment variables, never inside the script text.
pub fn make_with_windows(link: &Path, target: &Path, icon: &Path) -> Result<(), AppError> {
    const SCRIPT: &str = "$s = (New-Object -ComObject WScript.Shell).CreateShortcut($env:TS_LINK); \
        $s.TargetPath = $env:TS_TARGET; $s.IconLocation = $env:TS_ICON; \
        $s.WorkingDirectory = Split-Path $env:TS_TARGET; $s.Save()";
    let mut command = std::process::Command::new("powershell.exe");
    command
        .args([
            "-NoProfile",
            "-NonInteractive",
            "-ExecutionPolicy",
            "Bypass",
            "-Command",
            SCRIPT,
        ])
        .env("TS_LINK", link)
        .env("TS_TARGET", target)
        .env("TS_ICON", icon)
        .stdin(std::process::Stdio::null());
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        command.creation_flags(0x0800_0000);
    }
    let output = command.output().map_err(|e| {
        AppError::new(
            ErrorKind::Unknown,
            format!("Could not start PowerShell: {e}"),
        )
    })?;
    if output.status.success() && link.is_file() {
        Ok(())
    } else {
        Err(AppError::new(
            ErrorKind::Unknown,
            format!(
                "PowerShell could not make {}: {}",
                link.display(),
                String::from_utf8_lossy(&output.stderr).trim()
            ),
        ))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::assets::base64;
    use std::cell::RefCell;

    fn png(side: u32) -> Vec<u8> {
        let mut bytes = vec![
            0x89, b'P', b'N', b'G', 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, b'I', b'H', b'D', b'R',
        ];
        bytes.extend_from_slice(&side.to_be_bytes());
        bytes.extend_from_slice(&side.to_be_bytes());
        bytes.extend_from_slice(&[8, 6, 0, 0, 0, 1, 2, 3]);
        bytes
    }

    fn places(name: &str) -> (Places, PathBuf) {
        let dir = std::env::temp_dir().join(format!("ts-shortcut-{name}-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(dir.join("Spotify")).unwrap();
        std::fs::write(dir.join("Spotify").join("Spotify.exe"), b"original").unwrap();
        let p = Places {
            roaming: dir.clone(),
            local: dir.clone(),
        };
        (p, dir)
    }

    #[test]
    fn wraps_a_png_in_an_ico_with_the_right_header() {
        let ico = ico_from_png(&png(64)).unwrap();
        assert_eq!(&ico[..6], &[0, 0, 1, 0, 1, 0]);
        assert_eq!((ico[6], ico[7]), (64, 64));
        assert_eq!(
            u32::from_le_bytes([ico[14], ico[15], ico[16], ico[17]]) as usize,
            png(64).len()
        );
        assert_eq!(u32::from_le_bytes([ico[18], ico[19], ico[20], ico[21]]), 22);
        assert_eq!(&ico[22..], &png(64)[..]);
        // 256 is stored as 0.
        assert_eq!(
            (
                ico_from_png(&png(256)).unwrap()[6],
                ico_from_png(&png(256)).unwrap()[7]
            ),
            (0, 0)
        );
    }

    #[test]
    fn refuses_pictures_that_are_not_square_small_pngs() {
        for bad in [
            png(257),
            png(0),
            b"GIF89a....................".to_vec(),
            vec![1, 2, 3],
        ] {
            assert_eq!(ico_from_png(&bad).unwrap_err().kind, ErrorKind::Refused);
        }
        let mut wide = png(64);
        wide[16..20].copy_from_slice(&128u32.to_be_bytes());
        assert_eq!(ico_from_png(&wide).unwrap_err().kind, ErrorKind::Refused);
    }

    #[test]
    fn makes_one_shortcut_per_folder_pointing_at_spotify_with_our_icon_and_never_touches_spotify() {
        let (p, dir) = places("set");
        let dirs = vec![dir.join("Desktop"), dir.join("StartMenu")];
        let made = RefCell::new(Vec::new());
        let make = |link: &Path, target: &Path, icon: &Path| {
            made.borrow_mut()
                .push((link.to_path_buf(), target.to_path_buf(), icon.to_path_buf()));
            Ok(())
        };
        set_icon(&p, &dirs, &base64(&png(32)), &make).unwrap();
        let made = made.into_inner();
        assert_eq!(made.len(), 2);
        for ((link, target, icon), folder) in made.iter().zip(&dirs) {
            assert_eq!(link, &folder.join("Spotify (Morphfy JS Atelier).lnk"));
            assert_eq!(target, &p.spotify_exe());
            assert_eq!(
                icon.parent(),
                Some(dir.join("ThemeStudio").join("shortcut").as_path())
            );
            assert!(icon.is_file() && icon.extension().is_some_and(|e| e == "ico"));
        }
        assert!(is_active(&p));
        assert_eq!(std::fs::read(p.spotify_exe()).unwrap(), b"original");
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn regression_switching_the_picture_gives_the_shortcut_a_new_icon_file() {
        // Windows remembers an icon by its file name: under one name the Desktop kept showing the old picture.
        let (p, dir) = places("switch");
        let dirs = vec![dir.join("Desktop")];
        let used = RefCell::new(Vec::new());
        let make = |_: &Path, _: &Path, icon: &Path| {
            used.borrow_mut().push(icon.to_path_buf());
            Ok(())
        };
        set_icon(&p, &dirs, &base64(&png(32)), &make).unwrap();
        set_icon(&p, &dirs, &base64(&png(64)), &make).unwrap();
        let used = used.into_inner();
        assert_ne!(used[0], used[1], "the second picture must be a new file");
        assert!(used[1].is_file());
        assert!(!used[0].exists(), "the old picture is not left lying about");
        assert!(is_active(&p));
        reset_icon(&p, &dirs).unwrap();
        assert!(!used[1].exists() && !is_active(&p));
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn reset_removes_only_our_shortcuts_and_icon() {
        let (p, dir) = places("reset");
        let desktop = dir.join("Desktop");
        std::fs::create_dir_all(&desktop).unwrap();
        std::fs::write(desktop.join("Spotify.lnk"), "the owner's own").unwrap();
        let make = |link: &Path, _: &Path, _: &Path| {
            std::fs::write(link, "ours").map_err(|e| AppError::file(link, &e))
        };
        set_icon(&p, std::slice::from_ref(&desktop), &base64(&png(16)), &make).unwrap();
        assert!(desktop.join(SHORTCUT_NAME).is_file());
        reset_icon(&p, std::slice::from_ref(&desktop)).unwrap();
        assert!(!desktop.join(SHORTCUT_NAME).exists());
        assert!(!is_active(&p));
        assert_eq!(
            std::fs::read_to_string(desktop.join("Spotify.lnk")).unwrap(),
            "the owner's own"
        );
        assert_eq!(std::fs::read(p.spotify_exe()).unwrap(), b"original");
        // Resetting again, with nothing there, is fine.
        reset_icon(&p, std::slice::from_ref(&desktop)).unwrap();
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn shortcuts_from_before_the_rename_are_cleared_away() {
        let (p, dir) = places("renamed");
        let desktop = dir.join("Desktop");
        std::fs::create_dir_all(&desktop).unwrap();
        let make = |link: &Path, _: &Path, _: &Path| {
            std::fs::write(link, "ours").map_err(|e| AppError::file(link, &e))
        };
        // the names used before: the first one, and the one in the release that came out in between
        assert!(OLD_SHORTCUT_NAMES.contains(&"Spotify (Morphfy JS).lnk")); // OLD_SHORTCUT_NAME
        for name in OLD_SHORTCUT_NAMES {
            let old = desktop.join(name);
            std::fs::write(&old, "ours, old name").unwrap();
            set_icon(&p, std::slice::from_ref(&desktop), &base64(&png(16)), &make).unwrap();
            assert!(old != desktop.join(SHORTCUT_NAME) && !old.exists(), "made");
            assert!(desktop.join(SHORTCUT_NAME).is_file());
            std::fs::write(&old, "ours, old name").unwrap();
            reset_icon(&p, std::slice::from_ref(&desktop)).unwrap();
            assert!(!old.exists(), "removed");
        }
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn needs_spotify_and_a_real_picture_and_changes_nothing_otherwise() {
        let (p, dir) = places("refuse");
        let never = |_: &Path, _: &Path, _: &Path| -> Result<(), AppError> {
            panic!("must not make anything")
        };
        let dirs = vec![dir.join("Desktop")];
        assert!(set_icon(&p, &dirs, "not base64!", &never).is_err());
        assert!(set_icon(&p, &dirs, &base64(b"GIF89a"), &never).is_err());
        std::fs::remove_file(p.spotify_exe()).unwrap();
        let e = set_icon(&p, &dirs, &base64(&png(16)), &never).unwrap_err();
        assert_eq!(e.kind, ErrorKind::Refused);
        assert!(!is_active(&p));
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn the_folders_follow_the_test_seam_or_the_real_desktop_and_start_menu() {
        let (p, dir) = places("dirs");
        let seam =
            |name: &str| (name == "THEME_STUDIO_DATA_DIR").then(|| dir.clone().into_os_string());
        assert_eq!(
            shortcut_dirs(&p, seam),
            [dir.join("Desktop"), dir.join("StartMenu")]
        );
        let profile = dir.join("profile");
        std::fs::create_dir_all(profile.join("Desktop")).unwrap();
        let real = |name: &str| (name == "USERPROFILE").then(|| profile.clone().into_os_string());
        let found = shortcut_dirs(&p, real);
        assert_eq!(found[0], profile.join("Desktop"));
        assert!(
            found[1].ends_with("Start Menu\\Programs") || found[1].ends_with("Start Menu/Programs")
        );
        std::fs::remove_dir_all(dir).unwrap();
    }
}
