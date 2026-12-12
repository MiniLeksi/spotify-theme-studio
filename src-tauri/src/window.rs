//! Finds Theme Studio's own open window and brings it to the front, for the button's helper (ADR-0025).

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
    use windows_sys::Win32::UI::Input::KeyboardAndMouse::{KEYEVENTF_KEYUP, VK_MENU, keybd_event};
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        EnumWindows, GetWindowTextLengthW, GetWindowThreadProcessId, IsIconic, IsWindowVisible,
        SW_RESTORE, SetForegroundWindow, ShowWindow,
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
    // SAFETY: the window was just found; if it has closed meanwhile these calls do nothing.
    unsafe {
        if IsIconic(window) != 0 {
            ShowWindow(window, SW_RESTORE);
        }
        // Windows only lets the program that had the last key press take the front, and the helper is in the
        // background: a momentary Alt tap counts as that key press. Alt is released after the switch, so no menu opens.
        keybd_event(VK_MENU as u8, 0, 0, 0);
        SetForegroundWindow(window);
        keybd_event(VK_MENU as u8, 0, KEYEVENTF_KEYUP, 0);
    }
    true
}

/// Other systems have no Theme Studio window to find.
#[cfg(not(windows))]
pub fn show_existing(_exe: &Path) -> bool {
    false
}
