//! The Morphfy JS Atelier button inside Spotify (ADR-0025): the Spicetify extension, the small waiting helper that answers it,
//! and starting that helper with Windows while the button is on.
//!
//! The helper is this same program started with `--listen`: no window, no web view, one thread asleep in `accept`.

use crate::error::{AppError, ErrorKind};
use crate::places::Places;
use crate::spicetify::Spicetify;
use std::ffi::OsString;
use std::io::{Read, Write};
use std::net::{Ipv4Addr, SocketAddr, TcpListener, TcpStream};
use std::path::Path;
use std::time::{Duration, Instant};

/// The port the helper listens on. The extension has the same number written in it.
pub const PORT: u16 = 47821;
/// Starts the program as the waiting helper instead of the app.
pub const LISTEN_ARGUMENT: &str = "--listen";

/// Tells a Morphfy JS Atelier the helper starts to put itself in front.
pub const FROM_BUTTON_ARGUMENT: &str = "--from-button";
/// The web origin Spotify's own window has; only it may ask to open Morphfy JS Atelier.
pub const SPOTIFY_ORIGIN: &str = "https://xpui.app.spotify.com";
/// The extension's file name in Spicetify's `Extensions` folder.
pub const EXTENSION_FILE: &str = "theme-studio-button.js";
/// The extension's text, carried inside the program.
pub const EXTENSION: &str = include_str!("../resources/theme-studio-button.js");

/// What a request asks of the helper.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Request {
    Open,
    Preflight,
    Ping,
    Quit,
    Refused,
}

/// Reads the start of an HTTP request. `/open` needs Spotify's origin; `/ping` and `/quit` refuse any origin, which a
/// web page cannot leave out.
///
/// ```
/// use theme_studio_lib::button::{read_request, Request};
/// assert_eq!(read_request("GET /ping HTTP/1.1\r\n\r\n"), Request::Ping);
/// ```
pub fn read_request(head: &str) -> Request {
    let mut lines = head.split("\r\n");
    let mut first = lines.next().unwrap_or_default().split(' ');
    let (method, path) = (
        first.next().unwrap_or_default(),
        first.next().unwrap_or_default(),
    );
    let origin = lines
        .take_while(|line| !line.is_empty())
        .filter_map(|line| line.split_once(':'))
        .find(|(name, _)| name.eq_ignore_ascii_case("origin"))
        .map(|(_, value)| value.trim());
    let from_spotify = origin == Some(SPOTIFY_ORIGIN);
    match (method, path, origin) {
        ("POST", "/open", _) if from_spotify => Request::Open,
        ("OPTIONS", "/open", _) if from_spotify => Request::Preflight,
        ("GET", "/ping", None) => Request::Ping,
        ("POST", "/quit", None) => Request::Quit,
        _ => Request::Refused,
    }
}

/// The text `/ping` answers with, so a stranger on the same port is not taken for the helper.
const PING_ANSWER: &str = "theme-studio-button";

/// The whole HTTP answer to a request.
pub fn reply(request: Request) -> String {
    let status = match request {
        Request::Refused => "403 Forbidden",
        _ => "200 OK",
    };
    let body = if request == Request::Ping {
        PING_ANSWER
    } else {
        ""
    };
    let allow = match request {
        Request::Open | Request::Preflight => format!(
            "Access-Control-Allow-Origin: {SPOTIFY_ORIGIN}\r\nAccess-Control-Allow-Methods: POST\r\nAccess-Control-Allow-Private-Network: true\r\n"
        ),
        _ => String::new(),
    };
    format!(
        "HTTP/1.1 {status}\r\n{allow}Content-Length: {}\r\nConnection: close\r\n\r\n{body}",
        body.len()
    )
}

/// Ignores a second press while the first one is still starting the app (a double click must not open two windows).
pub fn may_start(last: Option<Instant>, now: Instant) -> bool {
    last.is_none_or(|then| now.saturating_duration_since(then) >= Duration::from_secs(3))
}

/// How long a caller may take to say what it wants; a silent one must not keep the helper busy.
const PATIENCE: Duration = Duration::from_secs(2);

fn read_head(stream: &mut TcpStream) -> String {
    let mut head = Vec::new();
    let mut chunk = [0_u8; 512];
    let started = Instant::now();
    while head.len() < 8192 && started.elapsed() < PATIENCE {
        match stream.read(&mut chunk) {
            Ok(0) | Err(_) => break,
            Ok(n) => head.extend_from_slice(&chunk[..n]),
        }
        if head.windows(4).any(|w| w == b"\r\n\r\n") {
            break;
        }
    }
    String::from_utf8_lossy(&head).into_owned()
}

/// Answers requests until one asks to quit. `open` is called for each press of the button.
pub fn serve(listener: &TcpListener, mut open: impl FnMut()) {
    for mut stream in listener.incoming().flatten() {
        let _ = stream.set_read_timeout(Some(PATIENCE));
        let _ = stream.set_write_timeout(Some(PATIENCE));
        let request = read_request(&read_head(&mut stream));
        // A caller that has already gone away is not a problem for the helper.
        let _ = stream.write_all(reply(request).as_bytes());
        match request {
            Request::Open => open(),
            Request::Quit => return,
            _ => {}
        }
    }
}

/// Where the helper listens; `THEME_STUDIO_BUTTON_PORT` moves it so tests never meet the owner's helper.
pub fn port(get: impl Fn(&str) -> Option<OsString>) -> u16 {
    get("THEME_STUDIO_BUTTON_PORT")
        .and_then(|v| v.to_str().and_then(|s| s.parse().ok()))
        .unwrap_or(PORT)
}

/// Sends the helper `line` (for example `GET /ping HTTP/1.1`) and returns its answer, or `None` when nothing is listening.
pub fn ask(port: u16, line: &str) -> Option<String> {
    let address = SocketAddr::from((Ipv4Addr::LOCALHOST, port));
    let mut stream = TcpStream::connect_timeout(&address, Duration::from_millis(500)).ok()?;
    stream.set_read_timeout(Some(PATIENCE * 3)).ok()?;
    stream
        .write_all(format!("{line}\r\nHost: 127.0.0.1\r\nContent-Length: 0\r\n\r\n").as_bytes())
        .ok()?;
    let mut answer = String::new();
    stream.read_to_string(&mut answer).ok()?;
    (!answer.is_empty()).then_some(answer)
}

/// The arguments `reg.exe` needs to start the helper with Windows (`on`) or to stop doing that.
pub fn run_key_arguments(exe: &Path, on: bool) -> Vec<String> {
    const KEY: &str = r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run";
    const NAME: &str = "ThemeStudioButton";
    let arguments: Vec<String> = if on {
        let command = format!("\"{}\" {LISTEN_ARGUMENT}", exe.display());
        ["add", KEY, "/v", NAME, "/t", "REG_SZ", "/d", &command, "/f"]
            .map(String::from)
            .to_vec()
    } else {
        ["delete", KEY, "/v", NAME, "/f"].map(String::from).to_vec()
    };
    arguments
}

fn extension_file(places: &Places) -> std::path::PathBuf {
    places.spicetify_extensions_dir().join(EXTENSION_FILE)
}

/// Whether the button has been added.
pub fn is_added(places: &Places) -> bool {
    extension_file(places).is_file()
}

fn file_error(what: &str, error: &std::io::Error) -> AppError {
    AppError::new(
        ErrorKind::Unknown,
        format!("Could not {what} the button's file: {error}"),
    )
}

/// Writes the extension, registers it with Spicetify and applies it (Spotify restarts). A failed apply leaves no button behind.
pub fn add(places: &Places, spicetify: &Spicetify) -> Result<(), AppError> {
    let file = extension_file(places);
    std::fs::create_dir_all(places.spicetify_extensions_dir())
        .map_err(|e| file_error("write", &e))?;
    std::fs::write(&file, EXTENSION).map_err(|e| file_error("write", &e))?;
    spicetify.add_extension(EXTENSION_FILE).inspect_err(|_| {
        let _ = spicetify.forget_extension(EXTENSION_FILE);
        let _ = std::fs::remove_file(&file);
    })
}

/// Takes the button out again and applies that (Spotify restarts).
pub fn remove(places: &Places, spicetify: &Spicetify) -> Result<(), AppError> {
    spicetify.remove_extension(EXTENSION_FILE)?;
    match std::fs::remove_file(extension_file(places)) {
        Err(e) if e.kind() != std::io::ErrorKind::NotFound => Err(file_error("remove", &e)),
        _ => Ok(()),
    }
}

/// Starts (`on`) or stops starting the helper with Windows. In a test run (`THEME_STUDIO_DATA_DIR`) it only writes
/// a note in the data folder, so tests never touch the owner's Windows.
pub fn set_autostart(places: &Places, exe: &Path, on: bool) -> Result<(), AppError> {
    let failed = |detail: String| {
        AppError::new(
            ErrorKind::Unknown,
            format!("Could not set start with Windows: {detail}"),
        )
    };
    if std::env::var_os("THEME_STUDIO_DATA_DIR").is_some() {
        let note = places.app_dir().join("button-autostart.txt");
        std::fs::create_dir_all(places.app_dir()).map_err(|e| failed(e.to_string()))?;
        return std::fs::write(note, if on { "on" } else { "off" })
            .map_err(|e| failed(e.to_string()));
    }
    let mut command = std::process::Command::new("reg.exe");
    command.args(run_key_arguments(exe, on));
    hidden(&mut command);
    let output = command.output().map_err(|e| failed(e.to_string()))?;
    // Deleting a value that is not there is already what was asked.
    if output.status.success() || !on {
        Ok(())
    } else {
        Err(failed(
            String::from_utf8_lossy(&output.stderr).trim().to_owned(),
        ))
    }
}

#[cfg(windows)]
fn hidden(command: &mut std::process::Command) {
    use std::os::windows::process::CommandExt;
    command.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
}

#[cfg(not(windows))]
fn hidden(_command: &mut std::process::Command) {}

fn environment_port() -> u16 {
    port(|name| std::env::var_os(name))
}

/// Starts the helper from `exe`, replacing one that is already waiting: after an install or update the old one would go on
/// opening the old program.
pub fn start_helper(exe: &Path, port: u16) -> Result<(), AppError> {
    let _ = ask(port, "POST /quit HTTP/1.1");
    let mut command = std::process::Command::new(exe);
    command
        .arg(LISTEN_ARGUMENT)
        .stdin(std::process::Stdio::null())
        .stdout(std::process::Stdio::null())
        .stderr(std::process::Stdio::null());
    hidden(&mut command);
    command.spawn().map(drop).map_err(|e| {
        AppError::new(
            ErrorKind::Unknown,
            format!("Could not start the button's helper: {e}"),
        )
    })
}

/// Asks a running helper to stop (before the button is removed, and before an update replaces the program).
pub fn stop_listening() {
    let _ = ask(environment_port(), "POST /quit HTTP/1.1");
}

/// The helper's whole life: wait for a press, open Morphfy JS Atelier, wait again. Returns when told to quit, or at once if
/// another helper already has the port.
pub fn run_listener() {
    let Ok(listener) = TcpListener::bind((Ipv4Addr::LOCALHOST, environment_port())) else {
        return;
    };
    let Ok(exe) = std::env::current_exe() else {
        return;
    };
    let mut last = None;
    serve(&listener, || {
        if crate::window::show_existing(&exe) {
            return;
        }
        let now = Instant::now();
        if may_start(last, now)
            && std::process::Command::new(&exe)
                .arg(FROM_BUTTON_ARGUMENT)
                .spawn()
                .is_ok()
        {
            last = Some(now);
        }
    });
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::thread;

    fn request(method: &str, path: &str, origin: Option<&str>) -> String {
        let origin = origin.map_or_else(String::new, |o| format!("Origin: {o}\r\n"));
        format!("{method} {path} HTTP/1.1\r\nHost: 127.0.0.1\r\n{origin}\r\n")
    }

    #[test]
    fn only_spotify_may_press_the_button() {
        assert_eq!(
            read_request(&request("POST", "/open", Some(SPOTIFY_ORIGIN))),
            Request::Open
        );
        assert_eq!(
            read_request(&request("OPTIONS", "/open", Some(SPOTIFY_ORIGIN))),
            Request::Preflight
        );
        for origin in [
            None,
            Some("https://example.com"),
            Some("https://xpui.app.spotify.com.evil.test"),
            Some("null"),
        ] {
            assert_eq!(
                read_request(&request("POST", "/open", origin)),
                Request::Refused,
                "{origin:?}"
            );
        }
        assert_eq!(
            read_request(&request("GET", "/open", Some(SPOTIFY_ORIGIN))),
            Request::Refused
        );
    }

    #[test]
    fn ping_and_quit_are_for_programs_on_this_pc_never_for_a_web_page() {
        assert_eq!(read_request(&request("GET", "/ping", None)), Request::Ping);
        assert_eq!(read_request(&request("POST", "/quit", None)), Request::Quit);
        for origin in [SPOTIFY_ORIGIN, "https://example.com"] {
            assert_eq!(
                read_request(&request("POST", "/quit", Some(origin))),
                Request::Refused
            );
            assert_eq!(
                read_request(&request("GET", "/ping", Some(origin))),
                Request::Refused
            );
        }
        assert_eq!(read_request(""), Request::Refused);
        assert_eq!(read_request("nonsense"), Request::Refused);
    }

    #[test]
    fn answers_say_what_spotify_is_allowed_to_read() {
        let open = reply(Request::Open);
        assert!(open.starts_with("HTTP/1.1 200 OK\r\n"), "{open}");
        assert!(open.contains(&format!(
            "Access-Control-Allow-Origin: {SPOTIFY_ORIGIN}\r\n"
        )));
        assert!(
            reply(Request::Preflight).contains("Access-Control-Allow-Private-Network: true\r\n")
        );
        assert!(reply(Request::Ping).ends_with("\r\n\r\ntheme-studio-button"));
        let no = reply(Request::Refused);
        assert!(no.starts_with("HTTP/1.1 403 "), "{no}");
        assert!(!no.contains("Access-Control-Allow-Origin"));
    }

    #[test]
    fn a_double_click_starts_the_app_once() {
        let now = Instant::now();
        assert!(may_start(None, now));
        assert!(!may_start(Some(now), now + Duration::from_millis(500)));
        assert!(may_start(Some(now), now + Duration::from_secs(5)));
    }

    #[test]
    fn serves_presses_until_told_to_quit_and_a_silent_caller_does_not_hang_it() {
        let listener = TcpListener::bind((Ipv4Addr::LOCALHOST, 0)).unwrap();
        let port = listener.local_addr().unwrap().port();
        let helper = thread::spawn(move || {
            let mut presses = 0;
            serve(&listener, || presses += 1);
            presses
        });
        let silent = TcpStream::connect((Ipv4Addr::LOCALHOST, port)).unwrap(); // says nothing
        let line = format!("POST /open HTTP/1.1\r\nOrigin: {SPOTIFY_ORIGIN}");
        assert!(ask(port, &line).unwrap().starts_with("HTTP/1.1 200"));
        assert!(
            ask(port, "POST /open HTTP/1.1\r\nOrigin: https://example.com")
                .unwrap()
                .starts_with("HTTP/1.1 403")
        );
        assert!(
            ask(port, "GET /ping HTTP/1.1")
                .unwrap()
                .ends_with("theme-studio-button")
        );
        assert!(
            ask(port, "POST /quit HTTP/1.1")
                .unwrap()
                .starts_with("HTTP/1.1 200")
        );
        assert_eq!(helper.join().unwrap(), 1);
        drop(silent);
        assert_eq!(ask(port, "GET /ping HTTP/1.1"), None);
    }

    #[test]
    fn the_port_can_be_moved_for_tests_only_to_a_real_port_number() {
        assert_eq!(port(|_| None), PORT);
        assert_eq!(
            port(|n| (n == "THEME_STUDIO_BUTTON_PORT").then(|| "5012".into())),
            5012
        );
        assert_eq!(port(|_| Some("not a number".into())), PORT);
    }

    #[test]
    fn starting_with_windows_is_one_value_under_the_users_run_key() {
        let exe = Path::new(r"C:\Program Files\Morphfy JS Atelier\theme-studio.exe");
        assert_eq!(
            run_key_arguments(exe, true),
            [
                "add",
                r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run",
                "/v",
                "ThemeStudioButton",
                "/t",
                "REG_SZ",
                "/d",
                "\"C:\\Program Files\\Morphfy JS Atelier\\theme-studio.exe\" --listen",
                "/f",
            ]
        );
        assert_eq!(
            run_key_arguments(exe, false),
            [
                "delete",
                r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run",
                "/v",
                "ThemeStudioButton",
                "/f"
            ]
        );
    }

    #[test]
    fn the_extension_asks_the_helper_and_nothing_else() {
        assert!(EXTENSION.contains(&format!("http://127.0.0.1:{PORT}/open")));
        assert_eq!(EXTENSION.matches("fetch(").count(), 1);
    }

    #[test]
    fn regression_an_old_helper_is_replaced_not_kept() {
        let listener = TcpListener::bind((Ipv4Addr::LOCALHOST, 0)).unwrap();
        let port = listener.local_addr().unwrap().port();
        let old = std::thread::spawn(move || serve(&listener, || {}));
        // The new program cannot be started here; what matters is that the old helper was told to go.
        let _ = start_helper(Path::new("Z:/no/such/theme-studio.exe"), port);
        let started = Instant::now();
        while !old.is_finished() && started.elapsed() < Duration::from_secs(5) {
            std::thread::sleep(Duration::from_millis(20));
        }
        let gone = old.is_finished();
        let _ = ask(port, "POST /quit HTTP/1.1");
        assert!(gone, "the old helper kept running");
    }
}
