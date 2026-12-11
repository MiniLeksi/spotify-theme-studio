//! Reading files back out of Theme Studio's data folder as data URIs, for the engine's `RenderAssets`
//! (fonts now, photos and icons later). Only `assets/…` and `images/…` can be read, never anything else on the PC.

use crate::error::{AppError, ErrorKind};
use crate::places::Places;
use std::path::PathBuf;

const TABLE: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

/// Standard base64 with padding.
///
/// ```
/// assert_eq!(theme_studio_lib::assets::base64(b"Man"), "TWFu");
/// assert_eq!(theme_studio_lib::assets::base64(b"Ma"), "TWE=");
/// ```
pub fn base64(bytes: &[u8]) -> String {
    let mut out = String::with_capacity(bytes.len().div_ceil(3) * 4);
    for chunk in bytes.chunks(3) {
        let n = (u32::from(chunk[0]) << 16)
            | (u32::from(*chunk.get(1).unwrap_or(&0)) << 8)
            | u32::from(*chunk.get(2).unwrap_or(&0));
        out.push(TABLE[(n >> 18) as usize & 63] as char);
        out.push(TABLE[(n >> 12) as usize & 63] as char);
        out.push(if chunk.len() > 1 {
            TABLE[(n >> 6) as usize & 63] as char
        } else {
            '='
        });
        out.push(if chunk.len() > 2 {
            TABLE[n as usize & 63] as char
        } else {
            '='
        });
    }
    out
}

fn mime(extension: &str) -> Option<&'static str> {
    Some(match extension {
        "woff2" => "font/woff2",
        "woff" => "font/woff",
        "ttf" => "font/ttf",
        "otf" => "font/otf",
        "jpg" | "jpeg" => "image/jpeg",
        "png" => "image/png",
        "webp" => "image/webp",
        "svg" => "image/svg+xml",
        _ => return None,
    })
}

/// The file for a data-folder path such as `assets/fonts/inter.woff2`, or a `Refused` error. Plain names only: no `..`,
/// no drive, no backslash, and only under `assets/` or `images/` (the same rule as the theme file format).
pub fn resolve(places: &Places, relative: &str) -> Result<PathBuf, AppError> {
    let mut parts = relative.split('/');
    let root = parts.next().unwrap_or_default();
    let rest: Vec<&str> = parts.collect();
    let plain = |s: &&str| {
        !s.is_empty()
            && !s.contains("..")
            && !s.starts_with('.')
            && s.chars()
                .all(|c| c.is_ascii_alphanumeric() || "_-.".contains(c))
    };
    if !(root == "assets" || root == "images") || rest.is_empty() || !rest.iter().all(plain) {
        return Err(AppError::new(
            ErrorKind::Refused,
            format!("not a file Theme Studio may read: {relative}"),
        ));
    }
    Ok(rest
        .iter()
        .fold(places.app_dir().join(root), |p, s| p.join(s)))
}

/// Reads `relative` as `data:<type>;base64,…`.
///
/// ```no_run
/// # use theme_studio_lib::{assets::read_asset, places::Places};
/// # let places = Places::from_env(|_| Some("D:/tmp".into())).unwrap();
/// let uri = read_asset(&places, "assets/fonts/inter.woff2").unwrap();
/// assert!(uri.starts_with("data:font/woff2;base64,"));
/// ```
pub fn read_asset(places: &Places, relative: &str) -> Result<String, AppError> {
    let path = resolve(places, relative)?;
    let extension = path
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or_default()
        .to_ascii_lowercase();
    let kind = mime(&extension).ok_or_else(|| {
        AppError::new(ErrorKind::Refused, format!("unknown file type: {relative}"))
    })?;
    let bytes = std::fs::read(&path).map_err(|e| AppError::file(&path, &e))?;
    Ok(format!("data:{kind};base64,{}", base64(&bytes)))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn places(name: &str) -> (Places, PathBuf) {
        let dir = std::env::temp_dir().join(format!("ts-assets-{name}-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        let places =
            Places::from_env(|n| (n == "THEME_STUDIO_DATA_DIR").then(|| dir.clone().into()))
                .unwrap();
        (places, dir)
    }

    #[test]
    fn base64_matches_the_standard_examples() {
        assert_eq!(base64(b""), "");
        assert_eq!(base64(b"f"), "Zg==");
        assert_eq!(base64(b"fo"), "Zm8=");
        assert_eq!(base64(b"foo"), "Zm9v");
        assert_eq!(base64(b"foobar"), "Zm9vYmFy");
        assert_eq!(base64(&[0xfb, 0xff]), "+/8=");
    }

    #[test]
    fn reads_a_font_as_a_data_uri() {
        let (places, dir) = places("read");
        let file = dir.join("ThemeStudio/assets/fonts/a.woff2");
        std::fs::create_dir_all(file.parent().unwrap()).unwrap();
        std::fs::write(&file, b"foo").unwrap();
        assert_eq!(
            read_asset(&places, "assets/fonts/a.woff2").unwrap(),
            "data:font/woff2;base64,Zm9v"
        );
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn refuses_paths_that_leave_the_data_folder() {
        let (places, dir) = places("refuse");
        for bad in [
            "../secret.txt",
            "assets/../../x.woff2",
            "assets/fonts/..\\x.woff2",
            "C:/Windows/win.ini",
            "/etc/passwd",
            "assets",
            "assets//a.woff2",
            "other/a.woff2",
            "assets/.hidden.woff2",
        ] {
            let e = read_asset(&places, bad).unwrap_err();
            assert_eq!(e.kind, ErrorKind::Refused, "{bad}");
        }
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn refuses_unknown_file_types_and_reports_missing_files() {
        let (places, dir) = places("types");
        assert_eq!(
            read_asset(&places, "assets/a.exe").unwrap_err().kind,
            ErrorKind::Refused
        );
        assert_eq!(
            read_asset(&places, "assets/a.woff2").unwrap_err().kind,
            ErrorKind::FileIo
        );
        std::fs::remove_dir_all(dir).unwrap();
    }
}
