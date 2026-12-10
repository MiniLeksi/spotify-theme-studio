//! Theme Studio's Rust shell.
//!
//! The shell stays thin on purpose (docs/explanation/architecture.md): it owns the things a web page
//! cannot do (run `spicetify`, read and write files in the app's data folder) and exposes them as
//! Tauri commands. All colour and theme logic lives in the TypeScript engine (`src/engine`).

/// The window title the owner sees. Kept in one place so the system test (I-002 U-08) and
/// `tauri.conf.json` can be checked against the same value.
///
/// ```
/// assert_eq!(theme_studio_lib::APP_TITLE, "Theme Studio");
/// ```
pub const APP_TITLE: &str = "Theme Studio";

/// Starts the desktop app. Called from `main.rs`; on mobile targets Tauri calls it directly.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            // Logs only in debug builds: release builds of a personal tool don't need a log file.
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running Theme Studio");
}

#[cfg(test)]
mod tests {
    use super::APP_TITLE;

    /// The window title in tauri.conf.json must match `APP_TITLE`, or the owner sees a different
    /// name than the one the tests look for.
    #[test]
    fn window_title_in_config_matches_app_title() {
        let config: serde_json::Value =
            serde_json::from_str(include_str!("../tauri.conf.json")).expect("tauri.conf.json is valid JSON");
        assert_eq!(config["app"]["windows"][0]["title"], APP_TITLE);
    }
}
