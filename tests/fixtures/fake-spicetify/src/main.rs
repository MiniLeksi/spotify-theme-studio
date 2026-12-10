//! Fake `spicetify` for tests. Never touches Spotify.
//!
//! Behaviour, driven by the folder named in `FAKE_SPICETIFY_STATE_DIR`:
//! 1. Appends one JSON line `{"args":[...]}` to `<dir>/calls.jsonl` for every call, so tests can check
//!    exactly what the app asked Spicetify to do, in order.
//! 2. Looks up the first argument (`apply`, `restore`, `-v`, `config`, …) in `<dir>/scenario.json`
//!    and prints that entry's `stdout` / `stderr`, optionally waits `sleepMs`, and exits with `exit`.
//!    Missing file or missing entry → the built-in defaults below (a healthy Spicetify 2.46.7).
//!
//! Example `scenario.json` (make `apply` fail the way an unsupported Spotify version does):
//! ```json
//! { "commands": { "apply": { "exit": 1, "stderr": "error: Spotify version not supported" } } }
//! ```

use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::io::Write;
use std::path::PathBuf;
use std::{env, fs, process, thread, time};

/// What one command answers. Every field is optional in scenario.json.
#[derive(Deserialize, Default, Clone)]
#[serde(default, rename_all = "camelCase")]
struct Reply {
    stdout: String,
    stderr: String,
    exit: i32,
    sleep_ms: u64,
}

#[derive(Deserialize, Default)]
#[serde(default)]
struct Scenario {
    commands: HashMap<String, Reply>,
}

#[derive(Serialize)]
struct Call<'a> {
    args: &'a [String],
}

/// Answers of a healthy, up-to-date Spicetify, used when the scenario doesn't say otherwise.
fn default_reply(command: &str) -> Reply {
    let stdout = match command {
        "-v" | "--version" => "2.46.7\n",
        "apply" | "backup" => "success: Spotify is spiced up!\n",
        "restore" => "success: Spotify is restored.\n",
        _ => "",
    };
    Reply {
        stdout: stdout.to_owned(),
        ..Reply::default()
    }
}

/// Exits with code 3 and a clear message: a test that forgot to set up the fake should fail loudly.
fn fail(message: &str) -> ! {
    eprintln!("fake-spicetify: {message}");
    process::exit(3);
}

fn main() {
    let args: Vec<String> = env::args().skip(1).collect();
    let Some(dir) = env::var_os("FAKE_SPICETIFY_STATE_DIR").map(PathBuf::from) else {
        fail("FAKE_SPICETIFY_STATE_DIR is not set");
    };

    // 1. Record the call (append-only, one JSON object per line).
    let line =
        serde_json::to_string(&Call { args: &args }).unwrap_or_else(|e| fail(&e.to_string()));
    let mut calls = fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open(dir.join("calls.jsonl"))
        .unwrap_or_else(|e| fail(&format!("cannot open calls.jsonl: {e}")));
    // One write per record: `writeln!` writes the text and the line break separately, so two fakes running at once
    // (the screen's version check and a test's command) could merge their records onto one line.
    calls
        .write_all(format!("{line}\n").as_bytes())
        .unwrap_or_else(|e| fail(&format!("cannot write calls.jsonl: {e}")));

    // 2. Answer from the scenario (a broken scenario file is a test bug: fail loudly, don't guess).
    let scenario: Scenario = match fs::read_to_string(dir.join("scenario.json")) {
        Ok(text) => {
            serde_json::from_str(&text).unwrap_or_else(|e| fail(&format!("bad scenario.json: {e}")))
        }
        Err(_) => Scenario::default(),
    };
    let command = args.first().map(String::as_str).unwrap_or("");
    let reply = scenario
        .commands
        .get(command)
        .cloned()
        .unwrap_or_else(|| default_reply(command));

    if reply.sleep_ms > 0 {
        thread::sleep(time::Duration::from_millis(reply.sleep_ms));
    }
    print!("{}", reply.stdout);
    eprint!("{}", reply.stderr);
    process::exit(reply.exit);
}
