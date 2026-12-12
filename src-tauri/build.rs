fn main() {
    // The icons are baked into the exe here. Without this line a changed icon is skipped and the old one stays.
    println!("cargo:rerun-if-changed=icons");
    tauri_build::build()
}
