//! Icons from the internet and icons the owner brings (I-007 U-03).
//!
//! Search and download go to the free Iconify service (`api.iconify.design`), which serves thousands of open-source icon sets
//! from one place `[observed 2026-12-11]`. The network is only touched here, in Rust (the page's CSP stays shut). Only sets whose
//! licence allows free use without credit are listed (see [`OPEN_LICENCES`]); the SVG text is handed to the page, which
//! cleans it with the engine's `sanitiseSvg` before anything is saved.

use crate::error::{AppError, ErrorKind};
use crate::google::Fetch;
use serde::Serialize;
use serde_json::Value;

const API: &str = "https://api.iconify.design";
/// Most results shown at once.
const LIMIT: usize = 48;
/// Longest SVG text accepted from the service (the engine's own limit, `MAX_SVG_BYTES`).
const MAX_SVG_BYTES: usize = 200_000;

/// Licences (SPDX names) that allow use and copying without having to credit anyone. Sets under any other licence are left
/// out of the results, so nothing the owner picks needs an attribution line.
pub const OPEN_LICENCES: &[&str] = &[
    "MIT",
    "Apache-2.0",
    "ISC",
    "CC0-1.0",
    "0BSD",
    "Unlicense",
    "BSD-3-Clause",
];

/// One search result: the icon's id (`set:name`), the set's plain name and its licence.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct IconHit {
    pub id: String,
    pub set_name: String,
    pub licence: String,
}

/// `set:name` with plain lower-case words only, so it can never carry anything into a web address.
fn check_icon_id(id: &str) -> Result<(&str, &str), AppError> {
    let plain = |s: &str| {
        !s.is_empty()
            && s.len() <= 64
            && s.bytes()
                .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-')
    };
    match id.split_once(':') {
        Some((set, name)) if plain(set) && plain(name) => Ok((set, name)),
        _ => Err(AppError::new(
            ErrorKind::Refused,
            format!("\"{id}\" is not an icon name"),
        )),
    }
}

/// Searches open-licence icons by name.
///
/// ```no_run
/// # use theme_studio_lib::{icons::search_icons, google::fetch_online};
/// let hits = search_icons("heart", &fetch_online).unwrap();
/// assert!(hits.iter().all(|h| h.id.contains(':')));
/// ```
pub fn search_icons(query: &str, fetch: Fetch) -> Result<Vec<IconHit>, AppError> {
    let words: Vec<&str> = query.split_whitespace().collect();
    let text = words.join(" ");
    if text.is_empty() {
        return Ok(Vec::new());
    }
    if text.len() > 40
        || !text
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b == b' ' || b == b'-')
    {
        return Err(AppError::new(
            ErrorKind::Refused,
            format!("\"{text}\" is not something to search for"),
        ));
    }
    let url = format!("{API}/search?query={}&limit=96", text.replace(' ', "%20"));
    let body: Value = serde_json::from_slice(&fetch(&url)?).map_err(|e| {
        AppError::new(
            ErrorKind::Unknown,
            format!("The icon search answered with something unreadable: {e}"),
        )
    })?;
    let sets = &body["collections"];
    let hits = body["icons"]
        .as_array()
        .map(Vec::as_slice)
        .unwrap_or_default()
        .iter()
        .filter_map(Value::as_str)
        .filter_map(|id| {
            let (set, _) = check_icon_id(id).ok()?;
            let licence = sets[set]["license"]["spdx"].as_str()?;
            OPEN_LICENCES.contains(&licence).then(|| IconHit {
                id: id.to_owned(),
                set_name: sets[set]["name"].as_str().unwrap_or(set).to_owned(),
                licence: licence.to_owned(),
            })
        })
        .take(LIMIT)
        .collect();
    Ok(hits)
}

/// The SVG text of one icon found by [`search_icons`].
pub fn fetch_icon_svg(id: &str, fetch: Fetch) -> Result<String, AppError> {
    let (set, name) = check_icon_id(id)?;
    let bytes = fetch(&format!("{API}/{set}/{name}.svg"))?;
    if bytes.len() > MAX_SVG_BYTES {
        return Err(AppError::new(ErrorKind::Refused, "the icon is too big"));
    }
    let text = String::from_utf8(bytes)
        .map_err(|_| AppError::new(ErrorKind::Refused, "the icon is not text"))?;
    if text.trim_start().starts_with("<svg") {
        Ok(text)
    } else {
        Err(AppError::new(
            ErrorKind::Refused,
            "the service did not send an SVG picture",
        ))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn canned(body: &'static str) -> impl Fn(&str) -> Result<Vec<u8>, AppError> {
        move |_| Ok(body.as_bytes().to_vec())
    }

    const SEARCH: &str = r#"{"icons":["mdi:heart","odd:heart","mdi:Bad Name","fa-brands:heart","lonely:heart"],
        "collections":{
          "mdi":{"name":"Material Design Icons","license":{"spdx":"Apache-2.0"}},
          "odd":{"name":"Odd Set","license":{"spdx":"CC-BY-4.0"}},
          "fa-brands":{"name":"Font Awesome Brands","license":{"spdx":"CC-BY-4.0"}}
        }}"#;

    #[test]
    fn keeps_only_icons_whose_set_has_a_licence_that_needs_no_credit() {
        let hits = search_icons("heart", &canned(SEARCH)).unwrap();
        assert_eq!(
            hits,
            [IconHit {
                id: "mdi:heart".into(),
                set_name: "Material Design Icons".into(),
                licence: "Apache-2.0".into()
            }]
        );
    }

    #[test]
    fn asks_the_service_with_the_words_typed() {
        let seen = std::sync::Mutex::new(String::new());
        let fetch = |url: &str| {
            *seen.lock().unwrap() = url.to_owned();
            Ok(br#"{"icons":[],"collections":{}}"#.to_vec())
        };
        search_icons("  play  button ", &fetch).unwrap();
        assert_eq!(
            *seen.lock().unwrap(),
            "https://api.iconify.design/search?query=play%20button&limit=96"
        );
    }

    #[test]
    fn an_empty_search_asks_nothing() {
        let never = |_: &str| -> Result<Vec<u8>, AppError> { panic!("must not ask") };
        assert_eq!(search_icons("   ", &never).unwrap(), []);
    }

    #[test]
    fn refuses_a_search_that_could_change_the_web_address() {
        for bad in ["a&b=c", "x/../y", "a#b", "é", &"a".repeat(41)] {
            let e = search_icons(bad, &canned("{}")).unwrap_err();
            assert_eq!(e.kind, ErrorKind::Refused, "{bad}");
        }
    }

    #[test]
    fn an_unreadable_answer_is_an_unknown_error_not_a_crash() {
        let e = search_icons("heart", &canned("<html>")).unwrap_err();
        assert_eq!(e.kind, ErrorKind::Unknown);
    }

    #[test]
    fn an_offline_search_stays_offline() {
        let fetch = |_: &str| Err(AppError::new(ErrorKind::Offline, "no network"));
        assert_eq!(
            search_icons("heart", &fetch).unwrap_err().kind,
            ErrorKind::Offline
        );
    }

    #[test]
    fn fetches_an_icon_from_its_set_and_name_only() {
        let seen = std::sync::Mutex::new(String::new());
        let fetch = |url: &str| {
            *seen.lock().unwrap() = url.to_owned();
            Ok(b"<svg viewBox=\"0 0 24 24\"></svg>".to_vec())
        };
        assert!(
            fetch_icon_svg("mdi:heart-outline", &fetch)
                .unwrap()
                .starts_with("<svg")
        );
        assert_eq!(
            *seen.lock().unwrap(),
            "https://api.iconify.design/mdi/heart-outline.svg"
        );
        for bad in [
            "mdi",
            "mdi:../x",
            "MDI:heart",
            "mdi:heart?x=1",
            ":x",
            "a:b:c",
        ] {
            assert_eq!(
                fetch_icon_svg(bad, &fetch).unwrap_err().kind,
                ErrorKind::Refused,
                "{bad}"
            );
        }
    }

    #[test]
    fn refuses_an_answer_that_is_not_an_svg_or_is_too_big() {
        let html = canned("<html>404</html>");
        assert_eq!(
            fetch_icon_svg("mdi:heart", &html).unwrap_err().kind,
            ErrorKind::Refused
        );
        let big = |_: &str| Ok(vec![b'a'; MAX_SVG_BYTES + 1]);
        assert_eq!(
            fetch_icon_svg("mdi:heart", &big).unwrap_err().kind,
            ErrorKind::Refused
        );
        let binary = |_: &str| Ok(vec![0xff, 0xfe, 0x00]);
        assert_eq!(
            fetch_icon_svg("mdi:heart", &binary).unwrap_err().kind,
            ErrorKind::Refused
        );
    }
}
