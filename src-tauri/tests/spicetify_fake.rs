//! Integration: the shell's Spicetify calls against the fake spicetify (tests/fixtures/fake-spicetify), a real .exe
//! that records every call and answers as scripted. Covers apply and restore success and each scripted failure
//! (docs/reference/testing.md §4). Build the fake first: `npm run fake-spicetify:build` (`npm run check` does).

use std::fs;
use std::path::PathBuf;
use theme_studio_lib::button;
use theme_studio_lib::environment::{self, SpotifyBuild};
use theme_studio_lib::error::ErrorKind;
use theme_studio_lib::places::Places;
use theme_studio_lib::spicetify::Spicetify;
use theme_studio_lib::store;

/// One isolated fake: its own state folder (calls.jsonl, scenario.json), so tests can run in parallel.
struct Fake {
    state: PathBuf,
}

impl Fake {
    fn new(test: &str) -> Self {
        let state = std::env::temp_dir().join(format!("ts-fake-{test}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&state);
        fs::create_dir_all(&state).unwrap();
        Self { state }
    }

    fn bin() -> PathBuf {
        let bin = PathBuf::from(env!("CARGO_MANIFEST_DIR"))
            .join("../tests/fixtures/fake-spicetify/target/debug/spicetify.exe");
        assert!(
            bin.is_file(),
            "The fake spicetify is not built: run `npm run fake-spicetify:build` first."
        );
        bin
    }

    fn spicetify(&self) -> Spicetify {
        Spicetify::new(Self::bin()).with_env("FAKE_SPICETIFY_STATE_DIR", &self.state)
    }

    /// Scripts the answers: `{ "<first argument>": { "exit": 1, "stderr": "…" } }`.
    fn script(&self, commands: serde_json::Value) {
        fs::write(
            self.state.join("scenario.json"),
            serde_json::json!({ "commands": commands }).to_string(),
        )
        .unwrap();
    }

    fn calls(&self) -> Vec<Vec<String>> {
        let Ok(text) = fs::read_to_string(self.state.join("calls.jsonl")) else {
            return Vec::new();
        };
        text.lines()
            .map(|line| {
                let call: serde_json::Value = serde_json::from_str(line).unwrap();
                call["args"]
                    .as_array()
                    .unwrap()
                    .iter()
                    .map(|a| a.as_str().unwrap().to_owned())
                    .collect()
            })
            .collect()
    }
}

impl Drop for Fake {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.state);
    }
}

fn args(list: &[&str]) -> Vec<String> {
    list.iter().map(|s| (*s).to_owned()).collect()
}

#[test]
fn apply_selects_our_theme_and_scheme_then_applies() {
    let fake = Fake::new("apply");
    fake.spicetify().apply("ocean-3f2a").unwrap();
    assert_eq!(
        fake.calls(),
        [
            args(&[
                "config",
                "current_theme",
                "ThemeStudio",
                "color_scheme",
                "ocean-3f2a"
            ]),
            args(&["apply"])
        ]
    );
}

#[test]
fn restore_runs_spicetify_restore() {
    let fake = Fake::new("restore");
    fake.spicetify().restore().unwrap();
    assert_eq!(fake.calls(), [args(&["restore"])]);
}

#[test]
fn reads_spicetifys_version() {
    let fake = Fake::new("version");
    assert_eq!(fake.spicetify().version().unwrap(), "2.46.7");
}

#[test]
fn a_failed_apply_reports_spicetifys_own_words() {
    let fake = Fake::new("apply-fails");
    fake.script(serde_json::json!({ "apply": { "exit": 1, "stderr": "error: Spotify version not supported\n" } }));
    let e = fake.spicetify().apply("ocean-3f2a").unwrap_err();
    assert_eq!(e.kind, ErrorKind::ApplyFailed);
    assert_eq!(
        e.detail,
        "spicetify apply failed (exit code 1): error: Spotify version not supported"
    );
}

#[test]
fn a_failed_config_stops_before_apply() {
    let fake = Fake::new("config-fails");
    fake.script(serde_json::json!({ "config": { "exit": 1, "stderr": "error: config-xpui.ini is broken" } }));
    let e = fake.spicetify().apply("ocean-3f2a").unwrap_err();
    assert_eq!(e.kind, ErrorKind::ApplyFailed);
    assert!(
        e.detail.starts_with(
            "spicetify config current_theme ThemeStudio color_scheme ocean-3f2a failed"
        ),
        "{}",
        e.detail
    );
    assert_eq!(
        fake.calls().len(),
        1,
        "apply must not run after config failed"
    );
}

#[test]
fn a_crash_with_only_standard_output_still_explains_itself() {
    let fake = Fake::new("crash");
    fake.script(serde_json::json!({ "apply": { "exit": 2, "stdout": "panic: something broke" } }));
    let e = fake.spicetify().apply("ocean-3f2a").unwrap_err();
    assert_eq!(
        e.detail,
        "spicetify apply failed (exit code 2): panic: something broke"
    );
}

/// What Spicetify 2.46.7 prints (on standard output, exit code 1) when Spotify updated itself since the last backup
/// (`CheckStates` in spicetify/cli `src/cmd/apply.go`).
const AFTER_SPOTIFY_UPDATE: &str = "warning Spotify version and backup version are mismatched.\n\
     info Spotify client possibly just had a new update\n\
     info Please run \"spicetify backup apply\"\n";

#[test]
fn regression_after_a_spotify_update_apply_runs_backup_apply_itself() {
    let fake = Fake::new("apply-after-update");
    fake.script(serde_json::json!({ "apply": { "exit": 1, "stdout": AFTER_SPOTIFY_UPDATE } }));
    fake.spicetify().apply("ocean-3f2a").unwrap();
    assert_eq!(
        fake.calls()[1..],
        [args(&["apply"]), args(&["backup", "apply"])]
    );
}

#[test]
fn no_backup_yet_is_also_fixed_by_backup_apply() {
    let fake = Fake::new("apply-no-backup");
    fake.script(serde_json::json!({ "apply": { "exit": 1,
        "stdout": "error You haven't backed up. Run \"spicetify backup apply\"\n" } }));
    fake.spicetify().apply("ocean-3f2a").unwrap();
    assert_eq!(fake.calls().last().unwrap(), &args(&["backup", "apply"]));
}

#[test]
fn a_spotify_that_needs_reinstalling_is_not_backed_up() {
    let fake = Fake::new("apply-reinstall");
    let said = "info Spotify cannot be backed up at this state. Please re-install Spotify then run \"spicetify backup apply\"";
    fake.script(serde_json::json!({ "apply": { "exit": 1, "stdout": said } }));
    let e = fake.spicetify().apply("ocean-3f2a").unwrap_err();
    assert_eq!(e.kind, ErrorKind::ApplyFailed);
    assert!(e.detail.contains("re-install Spotify"), "{}", e.detail);
    assert_eq!(fake.calls().len(), 2, "backup must not run");
}

#[test]
fn a_failed_backup_apply_reports_its_own_words() {
    let fake = Fake::new("backup-fails");
    fake.script(serde_json::json!({
        "apply": { "exit": 1, "stdout": AFTER_SPOTIFY_UPDATE },
        "backup": { "exit": 1, "stderr": "error: cannot write backup" }
    }));
    let e = fake.spicetify().apply("ocean-3f2a").unwrap_err();
    assert_eq!(e.kind, ErrorKind::ApplyFailed);
    assert_eq!(
        e.detail,
        "spicetify backup apply failed (exit code 1): error: cannot write backup"
    );
}

#[test]
fn switching_the_button_on_after_a_spotify_update_also_recovers() {
    let fake = Fake::new("extension-after-update");
    fake.script(serde_json::json!({ "apply": { "exit": 1, "stdout": AFTER_SPOTIFY_UPDATE } }));
    fake.spicetify()
        .add_extension("theme-studio-button.js")
        .unwrap();
    assert_eq!(fake.calls().last().unwrap(), &args(&["backup", "apply"]));
}

#[test]
fn a_failed_restore_is_reported() {
    let fake = Fake::new("restore-fails");
    fake.script(
        serde_json::json!({ "restore": { "exit": 1, "stderr": "error: backup not found" } }),
    );
    let e = fake.spicetify().restore().unwrap_err();
    assert_eq!(e.kind, ErrorKind::ApplyFailed);
    assert_eq!(
        e.detail,
        "spicetify restore failed (exit code 1): error: backup not found"
    );
}

#[test]
fn environment_detection_reads_spicetifys_version_and_survives_its_failure() {
    let fake = Fake::new("detect");
    let places = Places {
        roaming: fake.state.join("data"),
        local: fake.state.join("data"),
    };
    let env = environment::detect(&places, &fake.spicetify());
    assert_eq!(env.spotify, SpotifyBuild::Missing);
    assert_eq!(env.spicetify_version.as_deref(), Some("2.46.7"));
    fake.script(serde_json::json!({ "-v": { "exit": 1 } }));
    assert_eq!(
        environment::detect(&places, &fake.spicetify()).spicetify_version,
        None
    );
}

#[test]
fn the_whole_apply_flow_writes_files_then_drives_spicetify() {
    let fake = Fake::new("flow");
    let places = Places {
        roaming: fake.state.join("data"),
        local: fake.state.join("data"),
    };
    store::write_theme_files(&places, "ocean-3f2a", "[ocean-3f2a]\n", "body {}\n").unwrap();
    fake.spicetify().apply("ocean-3f2a").unwrap();
    let theme = places.spicetify_theme_dir();
    assert_eq!(
        fs::read_to_string(theme.join("color.ini")).unwrap(),
        "[ocean-3f2a]\n"
    );
    assert_eq!(
        fs::read_to_string(theme.join("user.css")).unwrap(),
        "body {}\n"
    );
    assert_eq!(fake.calls().last(), Some(&args(&["apply"])));
}

/// The app asks for the version whenever its screen opens, at the same moment a test may run another command, so two
/// fakes can write calls.jsonl at once. Each record must stay whole on its own line.
#[test]
fn regression_parallel_fakes_never_merge_two_records_onto_one_line() {
    let fake = Fake::new("parallel");
    let spicetify = fake.spicetify();
    std::thread::scope(|scope| {
        for _ in 0..24 {
            scope.spawn(|| {
                for _ in 0..4 {
                    spicetify.version().unwrap();
                }
            });
        }
    });
    let text = fs::read_to_string(fake.state.join("calls.jsonl")).unwrap();
    for line in text.lines() {
        assert_eq!(
            line, r#"{"args":["-v"]}"#,
            "a record was cut or merged:\n{text}"
        );
    }
    assert_eq!(text.lines().count(), 96);
}

/// Places inside one throwaway folder for the button tests.
fn button_places(test: &str) -> Places {
    let dir = std::env::temp_dir().join(format!("ts-button-{test}-{}", std::process::id()));
    let _ = fs::remove_dir_all(&dir);
    Places {
        roaming: dir.clone(),
        local: dir,
    }
}

#[test]
fn adding_the_button_writes_the_extension_registers_it_and_applies() {
    let fake = Fake::new("button-add");
    let places = button_places("add");
    assert!(!button::is_added(&places));
    button::add(&places, &fake.spicetify()).unwrap();
    assert!(button::is_added(&places));
    let written = fs::read_to_string(
        places
            .spicetify_extensions_dir()
            .join(button::EXTENSION_FILE),
    )
    .unwrap();
    assert_eq!(written, button::EXTENSION);
    assert_eq!(
        fake.calls(),
        [
            vec!["config", "extensions", "theme-studio-button.js"],
            vec!["apply"]
        ]
    );

    button::remove(&places, &fake.spicetify()).unwrap();
    assert!(!button::is_added(&places));
    assert_eq!(
        fake.calls()[2..],
        [
            vec!["config", "extensions", "theme-studio-button.js-"],
            vec!["apply"]
        ]
    );
}

#[test]
fn a_failed_apply_leaves_no_half_added_button() {
    let fake = Fake::new("button-fail");
    let places = button_places("fail");
    fake.script(serde_json::json!({ "apply": { "exit": 1, "stderr": "error: Spotify version not supported" } }));
    let error = button::add(&places, &fake.spicetify()).unwrap_err();
    assert_eq!(error.kind, ErrorKind::ApplyFailed);
    assert!(!button::is_added(&places));
    assert_eq!(
        fake.calls().last().unwrap(),
        &["config", "extensions", "theme-studio-button.js-"]
    );
}
