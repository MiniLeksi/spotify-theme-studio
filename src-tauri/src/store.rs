//! The owner's saved designs (`%APPDATA%\ThemeStudio\themes\<id>.json`) and the files Spicetify reads.
//! The shell only moves text: what a design means is the TypeScript engine's job (`parseTheme`, `renderSpicetifyTheme`).

use crate::error::{AppError, ErrorKind};
use crate::files::write_atomic;
use crate::places::{Places, check_design_id};
use serde::{Deserialize, Serialize};
use std::fs;

/// One saved design as stored: its id (the file name) and the file's text.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct StoredDesign {
    pub id: String,
    pub json: String,
}

/// Saves a design under its id, replacing an older save atomically. The text must at least be JSON: a broken file
/// would otherwise only show up the next time the owner opens it.
pub fn save_design(places: &Places, id: &str, json: &str) -> Result<(), AppError> {
    check_design_id(id)?;
    serde_json::from_str::<serde_json::Value>(json).map_err(|e| {
        AppError::new(
            ErrorKind::Unknown,
            format!("The design {id} is not valid JSON: {e}"),
        )
    })?;
    write_atomic(
        &places.designs_dir().join(format!("{id}.json")),
        json.as_bytes(),
    )
}

/// Every saved design, sorted by id. No folder yet means no designs. Files whose names aren't design ids (the
/// temporary files of an interrupted save, the owner's own notes) are skipped.
pub fn list_designs(places: &Places) -> Result<Vec<StoredDesign>, AppError> {
    let dir = places.designs_dir();
    let entries = match fs::read_dir(&dir) {
        Ok(entries) => entries,
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => return Ok(Vec::new()),
        Err(e) => return Err(AppError::file(&dir, &e)),
    };
    let mut designs = Vec::new();
    for entry in entries {
        let path = entry.map_err(|e| AppError::file(&dir, &e))?.path();
        let Some(id) = path
            .file_name()
            .and_then(|n| n.to_str())
            .and_then(|n| n.strip_suffix(".json"))
        else {
            continue;
        };
        if check_design_id(id).is_err() || !path.is_file() {
            continue;
        }
        let json = fs::read_to_string(&path).map_err(|e| AppError::file(&path, &e))?;
        designs.push(StoredDesign {
            id: id.to_owned(),
            json,
        });
    }
    designs.sort_by(|a, b| a.id.cmp(&b.id));
    Ok(designs)
}

/// Deletes a saved design. Deleting one that is already gone is not an error (the owner wanted it gone).
pub fn delete_design(places: &Places, id: &str) -> Result<(), AppError> {
    check_design_id(id)?;
    let path = places.designs_dir().join(format!("{id}.json"));
    match fs::remove_file(&path) {
        Err(e) if e.kind() != std::io::ErrorKind::NotFound => Err(AppError::file(&path, &e)),
        _ => Ok(()),
    }
}

/// Writes the two files Spicetify reads into its `Themes\ThemeStudio` folder, each atomically.
pub fn write_theme_files(
    places: &Places,
    id: &str,
    color_ini: &str,
    user_css: &str,
) -> Result<(), AppError> {
    check_design_id(id)?;
    let dir = places.spicetify_theme_dir();
    write_atomic(&dir.join("color.ini"), color_ini.as_bytes())?;
    write_atomic(&dir.join("user.css"), user_css.as_bytes())
}

/// What was applied last and on which Spotify, so the app can notice when Spotify updated itself (an update wipes
/// Spicetify's changes). Stored in `%APPDATA%\ThemeStudio\last-apply.json`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LastApply {
    pub id: String,
    pub spotify_version: Option<String>,
    /// Seconds since 1970 when the apply finished.
    pub applied_at: u64,
}

/// Remembers a finished apply. `now` is passed in so a test can fix the time.
pub fn record_last_apply(
    places: &Places,
    id: &str,
    spotify_version: Option<&str>,
    now: u64,
) -> Result<(), AppError> {
    check_design_id(id)?;
    let record = LastApply {
        id: id.to_owned(),
        spotify_version: spotify_version.map(str::to_owned),
        applied_at: now,
    };
    let json = serde_json::to_string(&record)
        .map_err(|e| AppError::new(ErrorKind::Unknown, format!("last-apply: {e}")))?;
    write_atomic(&places.last_apply_file(), json.as_bytes())
}

/// The last apply, or `None` when there was none or the file is damaged (a damaged note must never stop the app).
pub fn read_last_apply(places: &Places) -> Result<Option<LastApply>, AppError> {
    let path = places.last_apply_file();
    match fs::read_to_string(&path) {
        Ok(text) => Ok(serde_json::from_str(&text).ok()),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(None),
        Err(e) => Err(AppError::file(&path, &e)),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::PathBuf;

    fn places(test: &str) -> (Places, PathBuf) {
        let dir = std::env::temp_dir().join(format!("ts-store-{test}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        (
            Places {
                roaming: dir.clone(),
                local: dir.clone(),
            },
            dir,
        )
    }

    #[test]
    fn saves_lists_and_deletes_designs() {
        let (p, dir) = places("round-trip");
        assert_eq!(list_designs(&p).unwrap(), []);
        save_design(&p, "ocean-3f2a", "{\"name\":\"Ocean\"}").unwrap();
        save_design(&p, "amber-0001", "{}").unwrap();
        save_design(&p, "ocean-3f2a", "{\"name\":\"Ocean 2\"}").unwrap();
        let listed = list_designs(&p).unwrap();
        assert_eq!(
            listed,
            [
                StoredDesign {
                    id: "amber-0001".into(),
                    json: "{}".into()
                },
                StoredDesign {
                    id: "ocean-3f2a".into(),
                    json: "{\"name\":\"Ocean 2\"}".into()
                },
            ]
        );
        assert!(
            dir.join("ThemeStudio")
                .join("themes")
                .join("ocean-3f2a.json")
                .is_file()
        );
        delete_design(&p, "ocean-3f2a").unwrap();
        delete_design(&p, "ocean-3f2a").unwrap();
        assert_eq!(list_designs(&p).unwrap().len(), 1);
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn refuses_text_that_is_not_json_and_bad_ids() {
        let (p, _) = places("refuse");
        let e = save_design(&p, "ocean-3f2a", "{oops").unwrap_err();
        assert!(
            e.detail
                .starts_with("The design ocean-3f2a is not valid JSON"),
            "{}",
            e.detail
        );
        assert!(save_design(&p, "../evil-0000", "{}").is_err());
        assert!(delete_design(&p, "..\\x-0000").is_err());
        assert!(write_theme_files(&p, "a/b-0000", "", "").is_err());
    }

    #[test]
    fn skips_files_that_are_not_saved_designs() {
        let (p, dir) = places("skip");
        save_design(&p, "ocean-3f2a", "{}").unwrap();
        let designs = dir.join("ThemeStudio").join("themes");
        fs::write(designs.join("notes.txt"), "mine").unwrap();
        fs::write(designs.join(".ocean-3f2a.json.123.tmp"), "{").unwrap();
        fs::write(designs.join("Not An Id.json"), "{}").unwrap();
        fs::create_dir(designs.join("folder-0000.json")).unwrap();
        assert_eq!(
            list_designs(&p)
                .unwrap()
                .iter()
                .map(|d| d.id.as_str())
                .collect::<Vec<_>>(),
            ["ocean-3f2a"]
        );
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn writes_both_spicetify_files_into_the_theme_folder() {
        let (p, dir) = places("theme-files");
        write_theme_files(&p, "ocean-3f2a", "[ocean-3f2a]\n", "body{}").unwrap();
        let theme = dir.join("spicetify").join("Themes").join("ThemeStudio");
        assert_eq!(
            fs::read_to_string(theme.join("color.ini")).unwrap(),
            "[ocean-3f2a]\n"
        );
        assert_eq!(
            fs::read_to_string(theme.join("user.css")).unwrap(),
            "body{}"
        );
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn remembers_the_last_apply_and_its_spotify_version() {
        let (p, dir) = places("last-apply");
        assert_eq!(read_last_apply(&p).unwrap(), None);
        record_last_apply(&p, "ocean-3f2a", Some("1.3.13"), 1_700_000_000).unwrap();
        record_last_apply(&p, "amber-0001", None, 1_700_000_050).unwrap();
        assert_eq!(
            read_last_apply(&p).unwrap(),
            Some(LastApply {
                id: "amber-0001".into(),
                spotify_version: None,
                applied_at: 1_700_000_050
            })
        );
        let json: serde_json::Value = serde_json::from_str(
            &fs::read_to_string(dir.join("ThemeStudio").join("last-apply.json")).unwrap(),
        )
        .unwrap();
        assert_eq!(json["id"], "amber-0001");
        assert!(json["spotifyVersion"].is_null());
        assert!(record_last_apply(&p, "../x", None, 0).is_err());
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn regression_a_damaged_last_apply_note_reads_as_none() {
        let (p, dir) = places("last-apply-damaged");
        fs::create_dir_all(dir.join("ThemeStudio")).unwrap();
        fs::write(dir.join("ThemeStudio").join("last-apply.json"), "{oops").unwrap();
        assert_eq!(read_last_apply(&p).unwrap(), None);
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn an_unreadable_designs_folder_is_a_file_error() {
        let (p, dir) = places("unreadable");
        // A file where the folder should be.
        fs::create_dir_all(dir.join("ThemeStudio")).unwrap();
        fs::write(dir.join("ThemeStudio").join("themes"), "").unwrap();
        assert_eq!(list_designs(&p).unwrap_err().kind, ErrorKind::FileIo);
        fs::remove_dir_all(dir).unwrap();
    }
}
