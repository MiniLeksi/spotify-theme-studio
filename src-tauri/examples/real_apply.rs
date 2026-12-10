//! Manual acceptance helper (I-002 U-05): applies rendered theme files to the owner's REAL Spotify through the same
//! code the app uses, or restores it. Spotify restarts, so only run it after the owner said yes (CLAUDE.md §5.3).
//!
//! ```text
//! cargo run --example real_apply -- apply <design-id> <color.ini> <user.css>
//! cargo run --example real_apply -- restore
//! ```

use std::process::ExitCode;
use theme_studio_lib::places::Places;
use theme_studio_lib::spicetify::Spicetify;
use theme_studio_lib::store;

fn main() -> ExitCode {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let places = match Places::from_env(|name| std::env::var_os(name)) {
        Ok(places) => places,
        Err(e) => return fail(&e.detail),
    };
    let spicetify = Spicetify::new(places.spicetify_bin(|name| std::env::var_os(name)));
    let result = match args
        .iter()
        .map(String::as_str)
        .collect::<Vec<_>>()
        .as_slice()
    {
        ["apply", id, color_ini, user_css] => {
            let read =
                |path: &str| std::fs::read_to_string(path).map_err(|e| format!("{path}: {e}"));
            let (color_ini, user_css) = match (read(color_ini), read(user_css)) {
                (Ok(c), Ok(u)) => (c, u),
                (Err(e), _) | (_, Err(e)) => return fail(&e),
            };
            store::write_theme_files(&places, id, &color_ini, &user_css)
                .and_then(|()| spicetify.apply(id))
        }
        ["restore"] => spicetify.restore(),
        _ => {
            return fail(
                "usage: real_apply apply <design-id> <color.ini> <user.css> | real_apply restore",
            );
        }
    };
    match result {
        Ok(()) => {
            println!("done");
            ExitCode::SUCCESS
        }
        Err(e) => fail(&format!("{:?}: {}", e.kind, e.detail)),
    }
}

fn fail(message: &str) -> ExitCode {
    eprintln!("{message}");
    ExitCode::FAILURE
}
