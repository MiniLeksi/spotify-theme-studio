// Release builds are GUI-only: without this attribute Windows would also open a console window next to the app.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    theme_studio_lib::run();
}
