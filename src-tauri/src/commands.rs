//! The Tauri commands the UI calls through `src/adapters/tauri.ts`. Each one only reads the places and the Spicetify
//! path for this run (honouring the test seams) and hands over to the module that does the work. `async` puts them on a
//! worker thread, so a slow `spicetify apply` never freezes the window.

use crate::environment::{self, Environment};
use crate::error::AppError;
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
    spicetify(&places()?).apply(&id)
}

/// Puts Spotify back to normal. Spotify restarts.
#[tauri::command(async)]
pub fn spicetify_restore() -> Result<(), AppError> {
    spicetify(&places()?).restore()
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
