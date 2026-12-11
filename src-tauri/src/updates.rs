//! Self-updates (ADR-0020): ask GitHub's `latest.json` whether a newer version exists, and install it on the owner's click.
//!
//! Tauri's updater plugin does the work (download, signature check against the public key in `tauri.conf.json`, installer,
//! restart). This module only turns its answers into the app's own small types and error kinds. Nothing is installed
//! unless `install_update` is called, and the page only calls it from the **Update now** button.

use crate::error::{AppError, ErrorKind};
use serde::Serialize;
use tauri::{AppHandle, Url};
use tauri_plugin_updater::UpdaterExt;

/// The environment variable that points the app at another `latest.json` (system tests use a local fake server).
/// An update must still carry a valid signature, so this cannot be used to install anything unsigned.
pub const UPDATE_URL_VARIABLE: &str = "THEME_STUDIO_UPDATE_URL";

/// A newer version that is ready to install.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct UpdateInfo {
    /// For example `0.6.0`.
    pub version: String,
}

/// Reads the optional address override.
///
/// ```
/// use theme_studio_lib::updates::endpoint_override;
/// assert!(endpoint_override(None).unwrap().is_none());
/// assert!(endpoint_override(Some("http://127.0.0.1:9/latest.json")).unwrap().is_some());
/// assert!(endpoint_override(Some("not an address")).is_err());
/// ```
pub fn endpoint_override(value: Option<&str>) -> Result<Option<Url>, AppError> {
    match value.map(str::trim).filter(|v| !v.is_empty()) {
        None => Ok(None),
        Some(text) => Url::parse(text).map(Some).map_err(|e| {
            AppError::new(
                ErrorKind::Unknown,
                format!("{UPDATE_URL_VARIABLE} is not an address: {e}"),
            )
        }),
    }
}

/// Network trouble is "offline" (the page says so kindly); everything else about an update is `update-failed`.
pub fn map_error(error: &tauri_plugin_updater::Error) -> AppError {
    use tauri_plugin_updater::Error;
    let kind = match error {
        Error::Reqwest(_) | Error::Network(_) => ErrorKind::Offline,
        _ => ErrorKind::UpdateFailed,
    };
    AppError::new(kind, error.to_string())
}

fn updater(app: &AppHandle) -> Result<tauri_plugin_updater::Updater, AppError> {
    let mut builder = app.updater_builder();
    if let Some(url) = endpoint_override(std::env::var(UPDATE_URL_VARIABLE).ok().as_deref())? {
        builder = builder.endpoints(vec![url]).map_err(|e| map_error(&e))?;
    }
    builder.build().map_err(|e| map_error(&e))
}

/// Is a newer version published? `None` means the app is up to date.
pub async fn check(app: &AppHandle) -> Result<Option<UpdateInfo>, AppError> {
    let found = updater(app)?.check().await.map_err(|e| map_error(&e))?;
    Ok(found.map(|update| UpdateInfo {
        version: update.version,
    }))
}

/// Downloads the newest version, checks its signature, runs its installer and reopens the app. On Windows this
/// function does not return when it succeeds, because the app is closed for the installer.
pub async fn install(app: &AppHandle) -> Result<(), AppError> {
    let update = updater(app)?
        .check()
        .await
        .map_err(|e| map_error(&e))?
        .ok_or_else(|| AppError::new(ErrorKind::UpdateFailed, "no newer version is published"))?;
    update
        .download_and_install(|_chunk, _total| {}, || {})
        .await
        .map_err(|e| map_error(&e))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn no_override_means_the_address_in_the_config() {
        assert_eq!(endpoint_override(None).unwrap(), None);
        assert_eq!(endpoint_override(Some("   ")).unwrap(), None);
    }

    #[test]
    fn an_override_is_a_url() {
        let url = endpoint_override(Some(" http://127.0.0.1:4010/latest.json ")).unwrap();
        assert_eq!(url.unwrap().as_str(), "http://127.0.0.1:4010/latest.json");
    }

    #[test]
    fn a_bad_override_is_refused_not_ignored() {
        let error = endpoint_override(Some("::not a url::")).unwrap_err();
        assert_eq!(error.kind, ErrorKind::Unknown);
        assert!(error.detail.contains(UPDATE_URL_VARIABLE));
    }

    #[test]
    fn network_trouble_is_offline_and_a_bad_signature_is_an_update_failure() {
        use tauri_plugin_updater::Error;
        assert_eq!(
            map_error(&Error::Network("dns".into())).kind,
            ErrorKind::Offline
        );
        assert_eq!(
            map_error(&Error::ReleaseNotFound).kind,
            ErrorKind::UpdateFailed
        );
        assert_eq!(
            map_error(&Error::TargetNotFound("windows-x86_64".into())).kind,
            ErrorKind::UpdateFailed
        );
    }
}
