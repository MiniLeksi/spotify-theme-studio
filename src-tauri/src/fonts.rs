//! Fonts on the PC: the 20 starter fonts shipped inside the program, and the fonts Windows has installed.
//! The starter files are copied into `assets/fonts/` in the data folder on every start (cheap, and repairs a deleted
//! file), because the renderer reads fonts back through `read_asset` like every other asset.

use crate::error::{AppError, ErrorKind};
use crate::files::write_atomic;
use crate::places::Places;
use std::collections::BTreeSet;

macro_rules! bundled {
    ($($id:literal),* $(,)?) => {
        /// `(id, WOFF2 bytes)` of every starter font; the ids are `BUNDLED_FONTS` in `src/engine/fonts.ts`.
        pub const BUNDLED: &[(&str, &[u8])] = &[
            $(($id, include_bytes!(concat!("../assets/fonts/", $id, ".woff2")))),*
        ];
    };
}

bundled!(
    "inter",
    "manrope",
    "dm-sans",
    "plus-jakarta-sans",
    "space-grotesk",
    "outfit",
    "sora",
    "work-sans",
    "nunito",
    "rubik",
    "archivo",
    "ibm-plex-sans",
    "fraunces",
    "playfair-display",
    "lora",
    "dm-serif-display",
    "jetbrains-mono",
    "space-mono",
    "ibm-plex-mono",
    "bebas-neue",
);

/// Writes any starter font that is missing or the wrong size into `assets/fonts/`.
pub fn install_bundled(places: &Places) -> Result<(), AppError> {
    let dir = places.app_dir().join("assets").join("fonts");
    for (id, bytes) in BUNDLED {
        let path = dir.join(format!("{id}.woff2"));
        let same = std::fs::metadata(&path).is_ok_and(|m| m.len() == bytes.len() as u64);
        if !same {
            write_atomic(&path, bytes)?;
        }
    }
    Ok(())
}

/// Family names from `reg query …\Fonts` output. Lines look like `    Arial Bold (TrueType)    REG_SZ    arialbd.ttf`.
/// Style variants (Bold, Italic, …) and fonts for scripts without a plain family name collapse into their family.
///
/// ```
/// let out = "    Arial (TrueType)    REG_SZ    arial.ttf\n    Arial Bold Italic (TrueType)    REG_SZ    arialbi.ttf\n";
/// assert_eq!(theme_studio_lib::fonts::parse_windows_fonts(out), vec!["Arial"]);
/// ```
pub fn parse_windows_fonts(registry_output: &str) -> Vec<String> {
    const STYLES: &[&str] = &[
        "Bold",
        "Italic",
        "Oblique",
        "Regular",
        "Light",
        "Semilight",
        "Semibold",
        "Black",
    ];
    let mut names = BTreeSet::new();
    for line in registry_output.lines() {
        let Some((name, _)) = line.trim().split_once("    ") else {
            continue;
        };
        let name = name.trim();
        let name = name
            .strip_suffix("(TrueType)")
            .or_else(|| name.strip_suffix("(OpenType)"))
            .unwrap_or(name)
            .trim();
        // "Cambria & Cambria Math" style collections: keep the first family.
        let name = name.split(" & ").next().unwrap_or(name).trim();
        let mut words: Vec<&str> = name.split(' ').collect();
        while words.len() > 1 && words.last().is_some_and(|w| STYLES.contains(w)) {
            words.pop();
        }
        let family = words.join(" ");
        if !family.is_empty()
            && family
                .chars()
                .all(|c| c.is_alphanumeric() || " _.'+&-".contains(c))
        {
            names.insert(family);
        }
    }
    names.into_iter().collect()
}

/// The fonts Windows has installed (machine-wide and per-user), sorted, without style variants.
pub fn list_windows_fonts() -> Result<Vec<String>, AppError> {
    let mut all = String::new();
    for key in [
        r"HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Fonts",
        r"HKCU\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Fonts",
    ] {
        // A missing key (no per-user fonts) is normal: reg exits non-zero and prints nothing useful.
        if let Ok(out) = std::process::Command::new("reg")
            .args(["query", key])
            .output()
        {
            all.push_str(&String::from_utf8_lossy(&out.stdout));
        }
    }
    let fonts = parse_windows_fonts(&all);
    if fonts.is_empty() {
        return Err(AppError::new(
            ErrorKind::Unknown,
            "reg query listed no fonts",
        ));
    }
    Ok(fonts)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_starter_font_is_a_woff2_file() {
        assert_eq!(BUNDLED.len(), 20);
        for (id, bytes) in BUNDLED {
            assert_eq!(&bytes[..4], b"wOF2", "{id} is not a WOFF2 file");
        }
    }

    #[test]
    fn installs_missing_fonts_and_repairs_damaged_ones() {
        let dir = std::env::temp_dir().join(format!("ts-fonts-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        let places =
            Places::from_env(|n| (n == "THEME_STUDIO_DATA_DIR").then(|| dir.clone().into()))
                .unwrap();
        install_bundled(&places).unwrap();
        let inter = dir.join("ThemeStudio/assets/fonts/inter.woff2");
        assert_eq!(std::fs::read(&inter).unwrap().len(), BUNDLED[0].1.len());
        std::fs::write(&inter, b"damaged").unwrap();
        install_bundled(&places).unwrap();
        assert_eq!(std::fs::read(&inter).unwrap(), BUNDLED[0].1);
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn collapses_styles_into_families_and_skips_junk() {
        let out = "HKEY_LOCAL_MACHINE\\x\\Fonts\n    Segoe UI (TrueType)    REG_SZ    segoeui.ttf\n    Segoe UI Bold Italic (TrueType)    REG_SZ    segoeuiz.ttf\n    Segoe UI Semilight (TrueType)    REG_SZ    segoeuisl.ttf\n    Cambria & Cambria Math (TrueType)    REG_SZ    cambria.ttc\n    Bahnschrift (TrueType)    REG_SZ    bahnschrift.ttf\n    Weird\"; } (TrueType)    REG_SZ    x.ttf\n";
        assert_eq!(
            parse_windows_fonts(out),
            vec!["Bahnschrift", "Cambria", "Segoe UI"]
        );
    }
}
