//! What is installed: which Spotify, which version, and whether Spicetify answers. Everything here only READS
//! (ADR-0001: Spotify's files are never changed).

use crate::places::Places;
use crate::spicetify::Spicetify;
use serde::Serialize;
use std::fs;

/// Which Spotify the owner has.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum SpotifyBuild {
    /// The desktop build from spotify.com: the one Spicetify can theme.
    Desktop,
    /// The Microsoft Store build is installed: Spicetify can't theme it, and it gets in the way of the desktop build.
    Store,
    Missing,
}

/// The answer to "can Morphfy JS Atelier apply a design here?", sent to the UI.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Environment {
    pub spotify: SpotifyBuild,
    /// Spotify's version from its settings file, e.g. `1.3.13.2972.g6a2b09af`; `None` if it can't be read.
    pub spotify_version: Option<String>,
    /// Spicetify's version, e.g. `2.46.7`; `None` if it isn't installed or doesn't answer.
    pub spicetify_version: Option<String>,
}

/// Spotify's version from its settings file alone (no process is started), or `None` when it can't be read.
pub fn spotify_version(places: &Places) -> Option<String> {
    fs::read_to_string(places.spotify_prefs())
        .ok()
        .and_then(|prefs| version_from_prefs(&prefs))
}

/// Looks at the PC. The Store build wins over the desktop build when both are there, because then Spicetify's changes
/// don't show (`.claude/skills/spicetify-ops`, "Changes don't show").
pub fn detect(places: &Places, spicetify: &Spicetify) -> Environment {
    let store = fs::read_dir(places.store_packages_dir()).is_ok_and(|entries| {
        entries.flatten().any(|e| {
            e.file_name()
                .to_string_lossy()
                .starts_with("SpotifyAB.SpotifyMusic_")
        })
    });
    let spotify = if store {
        SpotifyBuild::Store
    } else if places.spotify_exe().is_file() {
        SpotifyBuild::Desktop
    } else {
        SpotifyBuild::Missing
    };
    Environment {
        spotify,
        spotify_version: spotify_version(places),
        spicetify_version: spicetify.version().ok().filter(|v| !v.is_empty()),
    }
}

/// Spotify's version from its `prefs` file (a line `app.last-launched-version="1.3.13.2972.g6a2b09af"`).
///
/// ```
/// use theme_studio_lib::environment::version_from_prefs;
/// assert_eq!(version_from_prefs("a=1\napp.last-launched-version=\"1.3.13\"\n").as_deref(), Some("1.3.13"));
/// ```
pub fn version_from_prefs(prefs: &str) -> Option<String> {
    prefs.lines().find_map(|line| {
        let value = line.trim().strip_prefix("app.last-launched-version=")?;
        let version = value.trim_matches('"');
        (!version.is_empty()).then(|| version.to_owned())
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::PathBuf;

    fn places(test: &str) -> (Places, PathBuf) {
        let dir = std::env::temp_dir().join(format!("ts-env-{test}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        (
            Places {
                roaming: dir.clone(),
                local: dir.clone(),
            },
            dir,
        )
    }

    fn no_spicetify() -> Spicetify {
        Spicetify::new("Z:/nowhere/spicetify.exe".into())
    }

    #[test]
    fn nothing_installed() {
        let (p, dir) = places("none");
        assert_eq!(
            detect(&p, &no_spicetify()),
            Environment {
                spotify: SpotifyBuild::Missing,
                spotify_version: None,
                spicetify_version: None
            }
        );
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn desktop_spotify_with_its_version() {
        let (p, dir) = places("desktop");
        fs::create_dir_all(dir.join("Spotify")).unwrap();
        fs::write(dir.join("Spotify").join("Spotify.exe"), b"").unwrap();
        fs::write(
            dir.join("Spotify").join("prefs"),
            "x=1\napp.last-launched-version=\"1.3.13.2972.g6a2b09af\"\n",
        )
        .unwrap();
        let env = detect(&p, &no_spicetify());
        assert_eq!(env.spotify, SpotifyBuild::Desktop);
        assert_eq!(
            env.spotify_version.as_deref(),
            Some("1.3.13.2972.g6a2b09af")
        );
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn the_store_build_wins_when_both_are_installed() {
        let (p, dir) = places("store");
        fs::create_dir_all(dir.join("Spotify")).unwrap();
        fs::write(dir.join("Spotify").join("Spotify.exe"), b"").unwrap();
        fs::create_dir_all(
            dir.join("Packages")
                .join("SpotifyAB.SpotifyMusic_zpdnekdrzrea0"),
        )
        .unwrap();
        assert_eq!(detect(&p, &no_spicetify()).spotify, SpotifyBuild::Store);
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn reads_the_version_line_and_nothing_else() {
        assert_eq!(version_from_prefs("app.last-launched-version=\"\"\n"), None);
        assert_eq!(version_from_prefs("app.other=\"1.0\"\n"), None);
        assert_eq!(
            version_from_prefs("  app.last-launched-version=1.2.3\r\n").as_deref(),
            Some("1.2.3")
        );
    }

    #[test]
    fn sends_the_ui_camel_case_names() {
        let json = serde_json::to_value(Environment {
            spotify: SpotifyBuild::Desktop,
            spotify_version: Some("1.3".into()),
            spicetify_version: None,
        })
        .unwrap();
        assert_eq!(
            json,
            serde_json::json!({ "spotify": "desktop", "spotifyVersion": "1.3", "spicetifyVersion": null })
        );
    }
}
