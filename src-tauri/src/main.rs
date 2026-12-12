// Release builds are GUI-only: without this attribute Windows would also open a console window next to the app.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    // Started as the Spotify button's waiting helper (ADR-0025): no window, no web view, just wait.
    if std::env::args().any(|a| a == theme_studio_lib::button::LISTEN_ARGUMENT) {
        theme_studio_lib::button::run_listener();
        return;
    }
    theme_studio_lib::run();
}
