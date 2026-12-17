//! Running the Spicetify CLI, the only way Morphfy JS Atelier changes Spotify (ADR-0001, `.claude/skills/spicetify-ops`).

use crate::error::{AppError, ErrorKind};
use crate::places::{THEME_FOLDER, check_design_id};
use std::ffi::OsString;
use std::path::PathBuf;
use std::process::{Command, Stdio};

/// Windows' "don't open a console window" process flag: without it every spicetify call would flash a black window.
#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

/// One spicetify executable, plus any extra environment its process should get (tests use this to point each run of
/// the fake at its own state folder without changing the test process's environment).
#[derive(Debug, Clone)]
pub struct Spicetify {
    bin: PathBuf,
    env: Vec<(OsString, OsString)>,
}

impl Spicetify {
    /// Spicetify at `bin` (from [`crate::places::Places::spicetify_bin`]).
    pub fn new(bin: PathBuf) -> Self {
        Self {
            bin,
            env: Vec::new(),
        }
    }

    /// The same Spicetify, started with one more environment variable.
    pub fn with_env(mut self, name: impl Into<OsString>, value: impl Into<OsString>) -> Self {
        self.env.push((name.into(), value.into()));
        self
    }

    /// Runs `spicetify <args>` without a console window and returns its standard output. A program that can't be
    /// started is `SpicetifyMissing`; a non-zero exit is `ApplyFailed` with Spicetify's own words as the detail.
    fn run(&self, args: &[&str]) -> Result<String, AppError> {
        self.run_and_tell(args).map_err(|(e, _)| e)
    }

    /// Like [`Spicetify::run`], but a failure also hands back everything Spicetify printed, on both outputs: its
    /// after-update advice goes to standard output even when something else is on standard error.
    fn run_and_tell(&self, args: &[&str]) -> Result<String, (AppError, String)> {
        let mut command = Command::new(&self.bin);
        command
            .args(args)
            .envs(self.env.iter().map(|(k, v)| (k, v)))
            .stdin(Stdio::null());
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            command.creation_flags(CREATE_NO_WINDOW);
        }
        let output = command.output().map_err(|e| {
            let kind = if e.kind() == std::io::ErrorKind::NotFound {
                ErrorKind::SpicetifyMissing
            } else {
                ErrorKind::Unknown
            };
            let error = AppError::new(kind, format!("Could not start {}: {e}", self.bin.display()));
            (error, String::new())
        })?;
        let stdout = String::from_utf8_lossy(&output.stdout).into_owned();
        if output.status.success() {
            return Ok(stdout);
        }
        let stderr = String::from_utf8_lossy(&output.stderr);
        let said = if stderr.trim().is_empty() {
            stdout.trim()
        } else {
            stderr.trim()
        };
        let code = output
            .status
            .code()
            .map_or_else(|| "no exit code".to_owned(), |c| format!("exit code {c}"));
        let error = AppError::new(
            ErrorKind::ApplyFailed,
            format!("spicetify {} failed ({code}): {said}", args.join(" ")),
        );
        Err((error, format!("{stdout}\n{stderr}")))
    }

    /// Runs `spicetify apply`. After Spotify updated itself (or before any backup) Spicetify refuses and asks for
    /// `spicetify backup apply`, which backs up the new Spotify and applies in one go, so that is run instead.
    /// Not when Spicetify says Spotify must be re-installed first: a backup would fail or keep broken files.
    fn apply_now(&self) -> Result<(), AppError> {
        match self.run_and_tell(&["apply"]) {
            Ok(_) => Ok(()),
            Err((_, said)) if wants_backup_apply(&said) => self.run(&["backup", "apply"]).map(drop),
            Err((error, _)) => Err(error),
        }
    }

    /// Spicetify's version, e.g. `2.46.7`.
    pub fn version(&self) -> Result<String, AppError> {
        self.run(&["-v"]).map(|out| out.trim().to_owned())
    }

    /// Makes design `id` (already written by `write_theme_files`) Spotify's theme and applies it. Spotify restarts.
    pub fn apply(&self, id: &str) -> Result<(), AppError> {
        check_design_id(id)?;
        self.run(&["config", "current_theme", THEME_FOLDER, "color_scheme", id])?;
        self.apply_now()
    }

    /// Switches the extension file `name` on and applies it. Spotify restarts.
    pub fn add_extension(&self, name: &str) -> Result<(), AppError> {
        self.run(&["config", "extensions", name])?;
        self.apply_now()
    }

    /// Takes `name` off Spicetify's list without applying (a trailing `-` removes).
    pub fn forget_extension(&self, name: &str) -> Result<(), AppError> {
        self.run(&["config", "extensions", &format!("{name}-")])
            .map(drop)
    }

    /// Switches the extension off and applies that. Spotify restarts.
    pub fn remove_extension(&self, name: &str) -> Result<(), AppError> {
        self.forget_extension(name)?;
        self.apply_now()
    }

    /// Puts Spotify back to how it was before Spicetify. Spotify restarts.
    pub fn restore(&self) -> Result<(), AppError> {
        self.run(&["restore"]).map(drop)
    }
}

/// Whether Spicetify's words ask for `spicetify backup apply` and nothing more (see [`Spicetify::apply_now`]).
///
/// ```
/// # use theme_studio_lib::spicetify::wants_backup_apply;
/// assert!(wants_backup_apply(r#"info Please run "spicetify backup apply""#));
/// assert!(!wants_backup_apply(r#"Please re-install Spotify then run "spicetify backup apply""#));
/// ```
pub fn wants_backup_apply(said: &str) -> bool {
    said.contains("spicetify backup apply") && !said.contains("re-install")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_missing_program_is_reported_as_spicetify_missing() {
        let e = Spicetify::new("Z:/nowhere/spicetify-does-not-exist.exe".into())
            .version()
            .unwrap_err();
        assert_eq!(e.kind, ErrorKind::SpicetifyMissing);
        assert!(
            e.detail.starts_with("Could not start Z:/nowhere/"),
            "{}",
            e.detail
        );
    }

    #[test]
    fn a_bad_id_is_refused_before_spicetify_runs() {
        let e = Spicetify::new("Z:/nowhere.exe".into())
            .apply("--help")
            .unwrap_err();
        assert_eq!(e.kind, ErrorKind::Unknown);
        assert_eq!(e.detail, "\"--help\" is not a valid design id.");
    }
}
