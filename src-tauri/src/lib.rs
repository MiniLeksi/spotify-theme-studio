//! Morphfy JS Atelier's Rust shell.
//!
//! The shell stays thin on purpose (docs/explanation/architecture.md): it owns the things a web page
//! cannot do (run `spicetify`, read and write files in the app's data folder) and exposes them as
//! Tauri commands. All colour and theme logic lives in the TypeScript engine (`src/engine`).

pub mod assets;
pub mod button;
pub mod commands;
pub mod environment;
pub mod error;
pub mod files;
pub mod fonts;
pub mod google;
pub mod icons;
pub mod places;
pub mod shortcut;
pub mod spicetify;
pub mod store;
pub mod updates;
pub mod window;

/// The window title the owner sees. Kept in one place so the system test (I-002 U-08) and
/// `tauri.conf.json` can be checked against the same value.
///
/// ```
/// assert_eq!(theme_studio_lib::APP_TITLE, "Morphfy JS Atelier");
/// ```
pub const APP_TITLE: &str = "Morphfy JS Atelier";

/// Starts the desktop app. Called from `main.rs`; on mobile targets Tauri calls it directly.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_updater::Builder::new().build())
        .setup(|app| {
            // Logs only in debug builds: release builds of a personal tool don't need a log file.
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            // The starter fonts live inside the program; put them where designs expect them. A failure only
            // means the bundled fonts are unavailable, never that the app can't start.
            if let Ok(places) = places::Places::from_env(|name| std::env::var_os(name))
                && let Err(error) = fonts::install_bundled(&places)
            {
                log::warn!("bundled fonts not installed: {}", error.detail);
            }
            // Started by the Spotify button: the helper has no right to put a window in front, so the app does it itself.
            #[cfg(windows)]
            if std::env::args().any(|a| a == button::FROM_BUTTON_ARGUMENT)
                && let Some(main) = tauri::Manager::get_webview_window(app, "main")
                && let Ok(handle) = main.hwnd()
            {
                window::bring_forward(handle.0 as isize);
            }
            wake_button_helper();
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::detect_environment,
            commands::write_theme_files,
            commands::spicetify_apply,
            commands::spicetify_restore,
            commands::read_last_apply,
            commands::save_theme,
            commands::list_themes,
            commands::delete_theme,
            commands::list_windows_fonts,
            commands::search_google_fonts,
            commands::download_google_font,
            commands::read_asset,
            commands::save_image,
            commands::save_icon_file,
            commands::search_icons,
            commands::fetch_icon_svg,
            commands::set_shortcut_icon,
            commands::reset_shortcut_icon,
            commands::shortcut_icon_active,
            commands::spotify_button_status,
            commands::add_spotify_button,
            commands::remove_spotify_button,
            commands::check_for_update,
            commands::install_update,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Morphfy JS Atelier");
}

/// When the Spotify button is on, makes sure its helper is waiting and still starts with Windows (the program may have
/// moved in an update). Runs off the main thread so it never delays the window.
pub fn wake_button_helper() {
    std::thread::spawn(|| {
        let Ok(places) = places::Places::from_env(|name| std::env::var_os(name)) else {
            return;
        };
        if !button::is_added(&places) {
            return;
        }
        if let Ok(exe) = commands::program_for_the_button()
            && let Err(error) = button::set_autostart(&places, &exe, true).and_then(|()| {
                button::start_helper(&exe, button::port(|name| std::env::var_os(name)))
            })
        {
            log::warn!("button helper not started: {}", error.detail);
        }
    });
}

#[cfg(test)]
mod tests {
    use super::APP_TITLE;

    /// The window title in tauri.conf.json must match `APP_TITLE`, or the owner sees a different
    /// name than the one the tests look for.
    #[test]
    fn window_title_in_config_matches_app_title() {
        let config: serde_json::Value = serde_json::from_str(include_str!("../tauri.conf.json"))
            .expect("tauri.conf.json is valid JSON");
        assert_eq!(config["app"]["windows"][0]["title"], APP_TITLE);
    }
}
