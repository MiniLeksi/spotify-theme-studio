//! The one error type every command returns (docs/explanation/architecture.md, "Error model").
//!
//! It crosses the IPC boundary as `{ "kind": "apply-failed", "detail": "…" }`. The UI turns `kind` into one plain-language
//! message and one suggested action (`src/ui/messages.ts`); `detail` is the technical text, kept for the log.

use serde::Serialize;
use std::path::Path;

/// What went wrong, in the few categories the UI knows how to explain.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum ErrorKind {
    /// `spicetify.exe` could not be started (not installed, or not where we look).
    SpicetifyMissing,
    /// The Microsoft Store build of Spotify is installed; Spicetify can't theme it.
    SpotifyStoreVersion,
    /// A file Spicetify or Morphfy JS Atelier needs is in use (Spotify still running).
    SpotifyRunningLocked,
    /// Spicetify ran but reported a failure.
    ApplyFailed,
    /// Reading or writing one of Morphfy JS Atelier's own files failed.
    FileIo,
    /// A download needed the internet and could not reach it.
    Offline,
    /// A request the app refuses on purpose: an unknown font, or one whose licence does not allow copying it.
    Refused,
    /// An update could not be found, downloaded, verified or installed (not just a missing connection).
    UpdateFailed,
    /// Something only the installed app may do (the development copy refuses it).
    InstalledOnly,
    /// Anything else, including a request the UI should never send (a malformed theme id).
    Unknown,
}

/// A failed command: its category and the technical detail.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct AppError {
    pub kind: ErrorKind,
    pub detail: String,
}

impl AppError {
    /// An error of `kind` with a technical `detail`.
    ///
    /// ```
    /// use theme_studio_lib::error::{AppError, ErrorKind};
    /// let e = AppError::new(ErrorKind::ApplyFailed, "error: Spotify version not supported");
    /// assert_eq!(e.kind, ErrorKind::ApplyFailed);
    /// ```
    pub fn new(kind: ErrorKind, detail: impl Into<String>) -> Self {
        Self {
            kind,
            detail: detail.into(),
        }
    }

    /// A file error that names the file, so the log says which one. A sharing violation (Windows error 32, the file is
    /// open in another program, usually Spotify) becomes `SpotifyRunningLocked`, which the UI can explain.
    pub fn file(path: &Path, error: &std::io::Error) -> Self {
        const ERROR_SHARING_VIOLATION: i32 = 32;
        let kind = if error.raw_os_error() == Some(ERROR_SHARING_VIOLATION) {
            ErrorKind::SpotifyRunningLocked
        } else {
            ErrorKind::FileIo
        };
        Self::new(kind, format!("{}: {error}", path.display()))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn crosses_the_ipc_boundary_as_kebab_case_kind_and_detail() {
        let json =
            serde_json::to_value(AppError::new(ErrorKind::SpicetifyMissing, "not found")).unwrap();
        assert_eq!(
            json,
            serde_json::json!({ "kind": "spicetify-missing", "detail": "not found" })
        );
    }

    #[test]
    fn every_kind_has_the_name_the_ui_expects() {
        let names: Vec<serde_json::Value> = [
            ErrorKind::SpicetifyMissing,
            ErrorKind::SpotifyStoreVersion,
            ErrorKind::SpotifyRunningLocked,
            ErrorKind::ApplyFailed,
            ErrorKind::FileIo,
            ErrorKind::Offline,
            ErrorKind::Refused,
            ErrorKind::UpdateFailed,
            ErrorKind::InstalledOnly,
            ErrorKind::Unknown,
        ]
        .iter()
        .map(|k| serde_json::to_value(k).unwrap())
        .collect();
        assert_eq!(
            names,
            [
                "spicetify-missing",
                "spotify-store-version",
                "spotify-running-locked",
                "apply-failed",
                "file-io",
                "offline",
                "refused",
                "update-failed",
                "installed-only",
                "unknown"
            ]
        );
    }

    #[test]
    fn a_locked_file_is_reported_as_spotify_running() {
        let locked = std::io::Error::from_raw_os_error(32);
        assert_eq!(
            AppError::file(Path::new("x"), &locked).kind,
            ErrorKind::SpotifyRunningLocked
        );
        let missing = std::io::Error::from(std::io::ErrorKind::NotFound);
        let e = AppError::file(Path::new("C:/a/b.json"), &missing);
        assert_eq!(e.kind, ErrorKind::FileIo);
        assert!(e.detail.starts_with("C:/a/b.json: "), "{}", e.detail);
    }
}
