//! Where things live on the owner's PC, and the two test seams that move them (ADR-0012, docs/reference/testing.md §4).
//!
//! Everything is derived from two roots, Windows' per-user folders `%APPDATA%` (roaming) and `%LOCALAPPDATA%` (local).
//! `THEME_STUDIO_DATA_DIR` replaces **both** with one folder, so a test's designs, Spicetify themes folder and "Spotify" all
//! sit in one throwaway directory. `THEME_STUDIO_SPICETIFY_BIN` names the spicetify executable to run (the fake in tests).

use crate::error::{AppError, ErrorKind};
use std::ffi::OsString;
use std::path::PathBuf;

/// The Spicetify theme folder name Morphfy JS Atelier writes into (`Themes\ThemeStudio`).
pub const THEME_FOLDER: &str = "ThemeStudio";

/// The two per-user roots everything else is built from.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Places {
    pub roaming: PathBuf,
    pub local: PathBuf,
}

/// Reads an environment variable; empty counts as unset (a blank seam must never point at the current folder).
fn non_empty(get: &impl Fn(&str) -> Option<OsString>, name: &str) -> Option<OsString> {
    get(name).filter(|v| !v.is_empty())
}

impl Places {
    /// The places for this run. `get` reads the environment (`std::env::var_os` in the app; a map in tests).
    ///
    /// ```
    /// use theme_studio_lib::places::Places;
    /// let places = Places::from_env(|name| (name == "THEME_STUDIO_DATA_DIR").then(|| "D:/tmp".into())).unwrap();
    /// assert_eq!(places.app_dir(), std::path::Path::new("D:/tmp").join("ThemeStudio"));
    /// ```
    pub fn from_env(get: impl Fn(&str) -> Option<OsString>) -> Result<Self, AppError> {
        if let Some(dir) = non_empty(&get, "THEME_STUDIO_DATA_DIR") {
            let dir = PathBuf::from(dir);
            return Ok(Self {
                roaming: dir.clone(),
                local: dir,
            });
        }
        let folder = |name: &str| {
            non_empty(&get, name).map(PathBuf::from).ok_or_else(|| {
                AppError::new(
                    ErrorKind::Unknown,
                    format!("Windows did not say where {name} is."),
                )
            })
        };
        Ok(Self {
            roaming: folder("APPDATA")?,
            local: folder("LOCALAPPDATA")?,
        })
    }

    /// Morphfy JS Atelier's own data folder (`%APPDATA%\ThemeStudio`).
    pub fn app_dir(&self) -> PathBuf {
        self.roaming.join("ThemeStudio")
    }

    /// Where saved designs are kept, one `<id>.json` each.
    pub fn designs_dir(&self) -> PathBuf {
        self.app_dir().join("themes")
    }

    /// The note of the last finished apply (which design, on which Spotify version).
    pub fn last_apply_file(&self) -> PathBuf {
        self.app_dir().join("last-apply.json")
    }

    /// Spicetify's folder for our theme (`%APPDATA%\spicetify\Themes\ThemeStudio`), observed with `spicetify path userdata`.
    pub fn spicetify_theme_dir(&self) -> PathBuf {
        self.roaming
            .join("spicetify")
            .join("Themes")
            .join(THEME_FOLDER)
    }

    /// Spicetify's folder for extensions, where the Morphfy JS Atelier button's file goes.
    pub fn spicetify_extensions_dir(&self) -> PathBuf {
        self.roaming.join("spicetify").join("Extensions")
    }

    /// The desktop build of Spotify (ADR-0001: only read, never changed).
    pub fn spotify_exe(&self) -> PathBuf {
        self.roaming.join("Spotify").join("Spotify.exe")
    }

    /// Spotify's settings file, read for its version.
    pub fn spotify_prefs(&self) -> PathBuf {
        self.roaming.join("Spotify").join("prefs")
    }

    /// Where Windows keeps Store apps' data; a `SpotifyAB.SpotifyMusic_…` folder means the Store build is installed.
    pub fn store_packages_dir(&self) -> PathBuf {
        self.local.join("Packages")
    }

    /// The spicetify executable: the test seam if set, else the standard install (`%LOCALAPPDATA%\spicetify`), else
    /// whatever `spicetify` is on the PATH.
    pub fn spicetify_bin(&self, get: impl Fn(&str) -> Option<OsString>) -> PathBuf {
        if let Some(bin) = non_empty(&get, "THEME_STUDIO_SPICETIFY_BIN") {
            return PathBuf::from(bin);
        }
        let installed = self.local.join("spicetify").join("spicetify.exe");
        if installed.is_file() {
            installed
        } else {
            PathBuf::from("spicetify")
        }
    }
}

/// Checks a design id before it becomes a file name or a Spicetify argument. Same rule as the theme format
/// (`src/engine/theme.ts`): lowercase words joined by `-`, ending in a 4-digit hex suffix, e.g. `ocean-night-3f2a`.
/// So no id can contain a path separator, start with `-` (an option to spicetify), or be empty.
pub fn check_design_id(id: &str) -> Result<(), AppError> {
    let bad = || {
        AppError::new(
            ErrorKind::Unknown,
            format!("\"{id}\" is not a valid design id."),
        )
    };
    if id.len() > 100 {
        return Err(bad());
    }
    let words: Vec<&str> = id.split('-').collect();
    let (suffix, name) = words.split_last().ok_or_else(bad)?;
    let word_ok = |w: &&str| {
        !w.is_empty()
            && w.bytes()
                .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit())
    };
    let suffix_ok = suffix.len() == 4
        && suffix
            .bytes()
            .all(|b| b.is_ascii_digit() || (b'a'..=b'f').contains(&b));
    if name.is_empty() || !name.iter().all(word_ok) || !suffix_ok {
        return Err(bad());
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashMap;

    fn env(pairs: &[(&str, &str)]) -> impl Fn(&str) -> Option<OsString> {
        let map: HashMap<String, OsString> = pairs
            .iter()
            .map(|(k, v)| ((*k).to_owned(), OsString::from(v)))
            .collect();
        move |name| map.get(name).cloned()
    }

    #[test]
    fn uses_the_windows_folders_normally() {
        let places = Places::from_env(env(&[
            ("APPDATA", "C:/U/Roaming"),
            ("LOCALAPPDATA", "C:/U/Local"),
        ]))
        .unwrap();
        assert_eq!(
            places.app_dir(),
            PathBuf::from("C:/U/Roaming").join("ThemeStudio")
        );
        assert_eq!(
            places.designs_dir(),
            PathBuf::from("C:/U/Roaming/ThemeStudio").join("themes")
        );
        assert_eq!(
            places.spicetify_theme_dir(),
            PathBuf::from("C:/U/Roaming/spicetify/Themes").join("ThemeStudio")
        );
        assert_eq!(
            places.spotify_exe(),
            PathBuf::from("C:/U/Roaming/Spotify").join("Spotify.exe")
        );
        assert_eq!(
            places.spotify_prefs(),
            PathBuf::from("C:/U/Roaming/Spotify").join("prefs")
        );
        assert_eq!(
            places.store_packages_dir(),
            PathBuf::from("C:/U/Local").join("Packages")
        );
    }

    #[test]
    fn the_data_dir_seam_moves_everything_into_one_folder() {
        let places = Places::from_env(env(&[
            ("THEME_STUDIO_DATA_DIR", "D:/t"),
            ("APPDATA", "C:/U/Roaming"),
            ("LOCALAPPDATA", "C:/U/Local"),
        ]))
        .unwrap();
        assert_eq!(
            places,
            Places {
                roaming: "D:/t".into(),
                local: "D:/t".into()
            }
        );
    }

    #[test]
    fn an_empty_seam_is_ignored_rather_than_meaning_the_current_folder() {
        let places = Places::from_env(env(&[
            ("THEME_STUDIO_DATA_DIR", ""),
            ("APPDATA", "C:/U/Roaming"),
            ("LOCALAPPDATA", "C:/U/Local"),
        ]))
        .unwrap();
        assert_eq!(places.roaming, PathBuf::from("C:/U/Roaming"));
        assert_eq!(
            places.spicetify_bin(env(&[("THEME_STUDIO_SPICETIFY_BIN", "")])),
            PathBuf::from("spicetify")
        );
    }

    #[test]
    fn says_which_windows_folder_is_missing() {
        let e = Places::from_env(env(&[("APPDATA", "C:/U/Roaming")])).unwrap_err();
        assert_eq!(e.detail, "Windows did not say where LOCALAPPDATA is.");
    }

    #[test]
    fn spicetify_comes_from_the_seam_then_the_install_folder_then_the_path() {
        let dir = std::env::temp_dir().join(format!("ts-places-{}", std::process::id()));
        let places = Places {
            roaming: dir.clone(),
            local: dir.clone(),
        };
        assert_eq!(
            places.spicetify_bin(env(&[("THEME_STUDIO_SPICETIFY_BIN", "D:/fake.exe")])),
            PathBuf::from("D:/fake.exe")
        );
        assert_eq!(places.spicetify_bin(env(&[])), PathBuf::from("spicetify"));
        std::fs::create_dir_all(dir.join("spicetify")).unwrap();
        std::fs::write(dir.join("spicetify").join("spicetify.exe"), b"").unwrap();
        assert_eq!(
            places.spicetify_bin(env(&[])),
            dir.join("spicetify").join("spicetify.exe")
        );
        std::fs::remove_dir_all(&dir).unwrap();
    }

    #[test]
    fn accepts_design_ids_in_the_theme_format() {
        for id in [
            "spotify-green-0000",
            "ocean-night-3f2a",
            "a-1b2c",
            "x2-y3-z4-ffff",
        ] {
            assert_eq!(check_design_id(id), Ok(()), "{id}");
        }
    }

    #[test]
    fn rejects_anything_that_could_escape_a_folder_or_become_an_option() {
        for id in [
            "",
            "-rm-0000",
            "a/../b-0000",
            r"a\b-0000",
            "Ocean-3f2a",
            "ocean-3F2A",
            "ocean--3f2a",
            "ocean-3f2",
            "ocean-3f2a1",
            "3f2a",
            "ocean 3f2a",
            "ocean-zzzz",
            "ocean.json-3f2a",
        ] {
            assert!(check_design_id(id).is_err(), "{id:?} should be rejected");
        }
        assert!(check_design_id(&format!("{}-0000", "a".repeat(100))).is_err());
    }
}
