//! The Tauri commands the UI calls through `src/adapters/tauri.ts`. Each one only reads the places and the Spicetify
//! path for this run (honouring the test seams) and hands over to the module that does the work. `async` puts them on a
//! worker thread, so a slow `spicetify apply` never freezes the window.

use crate::button;
use crate::environment::{self, Environment};
use crate::error::{AppError, ErrorKind};
use crate::places::Places;
use crate::spicetify::Spicetify;
use crate::store::{self, StoredDesign};

fn places() -> Result<Places, AppError> {
    Places::from_env(|name| std::env::var_os(name))
}

fn spicetify(places: &Places) -> Spicetify {
    Spicetify::new(places.spicetify_bin(|name| std::env::var_os(name)))
}

/// Which Spotify is installed, its version, and Spicetify's version.
#[tauri::command(async)]
pub fn detect_environment() -> Result<Environment, AppError> {
    let places = places()?;
    Ok(environment::detect(&places, &spicetify(&places)))
}

/// Writes `color.ini` and `user.css` (rendered by the engine) into Spicetify's theme folder.
#[tauri::command(async)]
pub fn write_theme_files(id: String, color_ini: String, user_css: String) -> Result<(), AppError> {
    store::write_theme_files(&places()?, &id, &color_ini, &user_css)
}

/// Makes design `id` Spotify's theme. Spotify restarts.
#[tauri::command(async)]
pub fn spicetify_apply(id: String) -> Result<(), AppError> {
    let places = places()?;
    let spicetify = spicetify(&places);
    spicetify.apply(&id)?;
    // Remember which Spotify this was applied to. Failing to write the note must not turn a finished apply into an error.
    let version = environment::spotify_version(&places);
    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map_or(0, |d| d.as_secs());
    if let Err(error) = store::record_last_apply(&places, &id, version.as_deref(), now) {
        log::warn!("last-apply note not written: {}", error.detail);
    }
    Ok(())
}

/// Which design was applied last and on which Spotify version, or nothing yet.
#[tauri::command(async)]
pub fn read_last_apply() -> Result<Option<store::LastApply>, AppError> {
    store::read_last_apply(&places()?)
}

/// Puts Spotify back to normal. Spotify restarts.
#[tauri::command(async)]
pub fn spicetify_restore() -> Result<(), AppError> {
    spicetify(&places()?).restore()
}

/// Whether the Morphfy JS Atelier button is in Spotify (ADR-0025).
#[tauri::command(async)]
pub fn spotify_button_status() -> Result<bool, AppError> {
    Ok(button::is_added(&places()?))
}

/// Adds the button to Spotify (it restarts), starts the waiting helper and makes it start with Windows.
#[tauri::command(async)]
pub fn add_spotify_button() -> Result<(), AppError> {
    let places = places()?;
    let exe = program_for_the_button()?;
    button::add(&places, &spicetify(&places))?;
    button::set_autostart(&places, &exe, true)?;
    button::start_helper(&exe, button::port(|name| std::env::var_os(name)))
}

/// Takes the button out of Spotify (it restarts) and stops the helper for good.
#[tauri::command(async)]
pub fn remove_spotify_button() -> Result<(), AppError> {
    let places = places()?;
    let exe = program_for_the_button()?;
    button::remove(&places, &spicetify(&places))?;
    button::stop_listening();
    button::set_autostart(&places, &exe, false)
}

/// The program the helper runs from. The development copy is refused: it only works while its dev server runs, so it
/// must never be what Windows starts.
pub fn program_for_the_button() -> Result<std::path::PathBuf, AppError> {
    let test_run = std::env::var_os("THEME_STUDIO_DATA_DIR").is_some();
    if cfg!(debug_assertions) && !test_run {
        return Err(AppError::new(
            ErrorKind::InstalledOnly,
            "the development copy cannot add the button",
        ));
    }
    std::env::current_exe().map_err(|e| {
        AppError::new(
            ErrorKind::Unknown,
            format!("Windows did not say where the program is: {e}"),
        )
    })
}

/// Saves a design's JSON under its id.
#[tauri::command(async)]
pub fn save_theme(id: String, json: String) -> Result<(), AppError> {
    store::save_design(&places()?, &id, &json)
}

/// Every saved design.
#[tauri::command(async)]
pub fn list_themes() -> Result<Vec<StoredDesign>, AppError> {
    store::list_designs(&places()?)
}

/// Deletes a saved design.
#[tauri::command(async)]
pub fn delete_theme(id: String) -> Result<(), AppError> {
    store::delete_design(&places()?, &id)
}

/// The fonts Windows has installed.
#[tauri::command(async)]
pub fn list_windows_fonts() -> Result<Vec<String>, AppError> {
    crate::fonts::list_windows_fonts()
}

/// Open-source Google fonts whose name contains `query`.
#[tauri::command(async)]
pub fn search_google_fonts(query: String) -> Result<Vec<crate::google::FontHit>, AppError> {
    crate::google::search_fonts(&places()?, &query, &crate::google::fetch_online)
}

/// Downloads a Google font into the data folder and returns it as a design font.
#[tauri::command(async)]
pub fn download_google_font(
    family: String,
    weights: Vec<u32>,
) -> Result<crate::google::DownloadedFont, AppError> {
    crate::google::download_font(&places()?, &family, &weights, &crate::google::fetch_online)
}

/// A file from the data folder (`assets/…` or `images/…`) as a data URI.
#[tauri::command(async)]
pub fn read_asset(path: String) -> Result<String, AppError> {
    crate::assets::read_asset(&places()?, &path)
}

/// Saves an uploaded or found icon (base64) as `assets/icons/<sha256>.<kind>` and returns that path.
#[tauri::command(async)]
pub fn save_icon_file(base64: String, kind: String) -> Result<String, AppError> {
    crate::assets::save_icon_file(&places()?, &base64, &kind)
}

/// Open-licence icons whose name matches `query`.
#[tauri::command(async)]
pub fn search_icons(query: String) -> Result<Vec<crate::icons::IconHit>, AppError> {
    crate::icons::search_icons(&query, &crate::google::fetch_online)
}

/// The SVG text of one icon from the search (the page cleans it before saving).
#[tauri::command(async)]
pub fn fetch_icon_svg(id: String) -> Result<String, AppError> {
    crate::icons::fetch_icon_svg(&id, &crate::google::fetch_online)
}

/// Makes Morphfy JS Atelier's own Spotify shortcuts (Desktop and Start menu) with the given icon (a PNG as base64).
#[tauri::command(async)]
pub fn set_shortcut_icon(png_base64: String) -> Result<(), AppError> {
    let places = places()?;
    let dirs = crate::shortcut::shortcut_dirs(&places, |name| std::env::var_os(name));
    crate::shortcut::set_icon(
        &places,
        &dirs,
        &png_base64,
        &crate::shortcut::make_with_windows,
    )
}

/// Removes Morphfy JS Atelier's shortcuts and their icon again.
#[tauri::command(async)]
pub fn reset_shortcut_icon() -> Result<(), AppError> {
    let places = places()?;
    let dirs = crate::shortcut::shortcut_dirs(&places, |name| std::env::var_os(name));
    crate::shortcut::reset_icon(&places, &dirs)
}

/// True when Morphfy JS Atelier's own Spotify shortcut icon is in place.
#[tauri::command(async)]
pub fn shortcut_icon_active() -> Result<bool, AppError> {
    Ok(crate::shortcut::is_active(&places()?))
}

/// Saves a shrunken JPEG (base64) as `images/<sha256>.jpg` and returns that path.
#[tauri::command(async)]
pub fn save_image(jpeg_base64: String) -> Result<String, AppError> {
    crate::assets::save_image(&places()?, &jpeg_base64)
}

/// Is a newer version of Morphfy JS Atelier published? `None`: this is the newest.
#[tauri::command]
pub async fn check_for_update(
    app: tauri::AppHandle,
) -> Result<Option<crate::updates::UpdateInfo>, AppError> {
    crate::updates::check(&app).await
}

/// Installs the newest version and reopens the app. Only the **Update now** button calls this.
#[tauri::command]
pub async fn install_update(app: tauri::AppHandle) -> Result<(), AppError> {
    // The helper runs from the program being replaced, so it has to stop first. The new version starts it again.
    button::stop_listening();
    let installed = crate::updates::install(&app).await;
    if installed.is_err() {
        crate::wake_button_helper();
    }
    installed
}
