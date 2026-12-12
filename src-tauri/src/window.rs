//! Finds Morphfy JS Atelier's own open window and brings it to the front, for the button's helper (ADR-0025).

use std::path::Path;

/// True when a visible window of the program at `exe` was found (and asked to come to the front).
///
/// ```
/// assert!(!theme_studio_lib::window::show_existing(std::path::Path::new("Z:/not/running.exe")));
/// ```
#[cfg(windows)]
pub fn show_existing(exe: &Path) -> bool {
    use windows_sys::Win32::Foundation::{CloseHandle, HWND, LPARAM};
    use windows_sys::Win32::System::Threading::{
        GetCurrentProcessId, OpenProcess, PROCESS_QUERY_LIMITED_INFORMATION,
        QueryFullProcessImageNameW,
    };
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        EnumWindows, GetWindowTextLengthW, GetWindowThreadProcessId, IsWindowVisible,
    };

    struct Search {
        exe: String,
        found: Option<HWND>,
    }

    fn program_of(process: u32) -> Option<String> {
        // SAFETY: the handle is checked before use and closed; the buffer's length is passed with it.
        unsafe {
            let handle = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, 0, process);
            if handle.is_null() {
                return None;
            }
            let mut buffer = [0_u16; 1024];
            let mut length = buffer.len() as u32;
            let ok = QueryFullProcessImageNameW(handle, 0, buffer.as_mut_ptr(), &mut length);
            CloseHandle(handle);
            (ok != 0).then(|| String::from_utf16_lossy(&buffer[..length as usize]).to_lowercase())
        }
    }

    unsafe extern "system" fn look(window: HWND, data: LPARAM) -> i32 {
        // SAFETY: `data` is the `Search` that `show_existing` passed to `EnumWindows`, alive for the whole call.
        let search = unsafe { &mut *(data as *mut Search) };
        let mut process = 0;
        // SAFETY: `window` comes from `EnumWindows`.
        let (visible, titled) = unsafe {
            GetWindowThreadProcessId(window, &mut process);
            (
                IsWindowVisible(window) != 0,
                GetWindowTextLengthW(window) > 0,
            )
        };
        // SAFETY: no arguments.
        let own = unsafe { GetCurrentProcessId() };
        if visible
            && titled
            && process != own
            && program_of(process).as_deref() == Some(search.exe.as_str())
        {
            search.found = Some(window);
            return 0; // stop looking
        }
        1
    }

    let mut search = Search {
        exe: exe.to_string_lossy().to_lowercase(),
        found: None,
    };
    // SAFETY: `look` only uses the pointer while `EnumWindows` runs.
    unsafe { EnumWindows(Some(look), std::ptr::from_mut(&mut search) as LPARAM) };
    let Some(window) = search.found else {
        return false;
    };
    bring_forward(window as isize);
    true
}

/// Restores `window` if it is minimised and puts it in front of the other windows. Used by the button's helper for an
/// open Morphfy JS Atelier, and by a Morphfy JS Atelier the helper has just started (Windows would otherwise leave it behind the
/// window the owner clicked in).
///
/// ```
/// theme_studio_lib::window::bring_forward(0); // a window that is gone: nothing happens
/// ```
#[cfg(windows)]
pub fn bring_forward(window: isize) {
    use windows_sys::Win32::UI::Input::KeyboardAndMouse::{
        INPUT, INPUT_0, INPUT_MOUSE, MOUSEEVENTF_MOVE, MOUSEINPUT, SendInput,
    };
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        IsIconic, IsWindow, SW_RESTORE, SetForegroundWindow, ShowWindow,
    };

    let window = window as *mut std::ffi::c_void;
    // SAFETY: these calls accept any handle; the first check leaves early when it is not a window.
    unsafe {
        if IsWindow(window) == 0 {
            return;
        }
        if IsIconic(window) != 0 {
            ShowWindow(window, SW_RESTORE);
        }
        // Windows only lets the program that sent the last input take the front, and this one is in the background. A
        // mouse move of zero distance counts as that input and does nothing else (no key, so no menu can open).
        let nudge = INPUT {
            r#type: INPUT_MOUSE,
            Anonymous: INPUT_0 {
                mi: MOUSEINPUT {
                    dx: 0,
                    dy: 0,
                    mouseData: 0,
                    dwFlags: MOUSEEVENTF_MOVE,
                    time: 0,
                    dwExtraInfo: 0,
                },
            },
        };
        SendInput(1, &nudge, size_of::<INPUT>() as i32);
        SetForegroundWindow(window);
    }
}

/// Other systems have no Morphfy JS Atelier window to find.
#[cfg(not(windows))]
pub fn show_existing(_exe: &Path) -> bool {
    false
}

/// Other systems leave the window where it is.
#[cfg(not(windows))]
pub fn bring_forward(_window: isize) {}
