//! Google Fonts: search the catalogue and download one font into `assets/fonts/` (I-006 U-04).
//!
//! Network access happens only here, in Rust (the page's CSP stays shut). Two public Google endpoints are used: the catalogue
//! list (`fonts.google.com/metadata/fonts`, kept in the data folder so search still works offline once seen) and the CSS API
//! (`fonts.googleapis.com/css2`), which names the WOFF2 file. Only families the catalogue marks `isOpenSource` are
//! downloaded; a licence note is stored next to each file.

use crate::error::{AppError, ErrorKind};
use crate::files::write_atomic;
use crate::places::Places;
use serde::Serialize;
use serde_json::Value;
use std::time::Duration;

const CATALOGUE_URL: &str = "https://fonts.google.com/metadata/fonts";
const CSS_URL: &str = "https://fonts.googleapis.com/css2";
const FILE_HOST: &str = "https://fonts.gstatic.com/";
/// A modern browser's name, so Google answers with WOFF2 files.
const BROWSER: &str = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";

/// Fetches a URL's bytes; the app uses [`fetch_online`], tests pass a canned one.
pub type Fetch<'a> = &'a dyn Fn(&str) -> Result<Vec<u8>, AppError>;

/// One search result.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct FontHit {
    pub family: String,
    pub category: String,
    pub weights: Vec<u32>,
}

/// A downloaded font, shaped like the engine's `FontRef`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct DownloadedFont {
    pub id: String,
    pub family: String,
    pub source: &'static str,
    pub file: String,
    pub weights: Vec<u32>,
}

/// The real fetch: `ureq`, 20 s limit; every network failure becomes `Offline`.
pub fn fetch_online(url: &str) -> Result<Vec<u8>, AppError> {
    let agent: ureq::Agent = ureq::Agent::config_builder()
        .timeout_global(Some(Duration::from_secs(20)))
        .build()
        .into();
    let mut response = agent
        .get(url)
        .header("User-Agent", BROWSER)
        .call()
        .map_err(|e| AppError::new(ErrorKind::Offline, e.to_string()))?;
    response
        .body_mut()
        .with_config()
        .limit(20 * 1024 * 1024)
        .read_to_vec()
        .map_err(|e| AppError::new(ErrorKind::Offline, e.to_string()))
}

/// The catalogue, from the saved copy if there is one, else from Google (and saved).
fn catalogue(places: &Places, fetch: Fetch) -> Result<Value, AppError> {
    let cache = places.app_dir().join("cache").join("google-fonts.json");
    let bytes = match std::fs::read(&cache) {
        Ok(bytes) => bytes,
        Err(_) => {
            let bytes = fetch(CATALOGUE_URL)?;
            // A failed save only costs a download next time.
            let _ = write_atomic(&cache, &bytes);
            bytes
        }
    };
    serde_json::from_slice(&bytes).map_err(|e| {
        AppError::new(
            ErrorKind::Unknown,
            format!("Google's font list is unreadable: {e}"),
        )
    })
}

fn families(catalogue: &Value) -> impl Iterator<Item = &Value> {
    catalogue["familyMetadataList"]
        .as_array()
        .into_iter()
        .flatten()
}

/// Weights a family offers: the `fonts` keys without italics (`"400"`, `"700i"`).
fn weights_of(family: &Value) -> Vec<u32> {
    let mut weights: Vec<u32> = family["fonts"]
        .as_object()
        .into_iter()
        .flatten()
        .filter_map(|(k, _)| k.parse().ok())
        .collect();
    weights.sort_unstable();
    weights
}

/// Up to 30 open-source families whose name contains `query` (case-insensitive), most popular first.
pub fn search_fonts(places: &Places, query: &str, fetch: Fetch) -> Result<Vec<FontHit>, AppError> {
    let needle = query.trim().to_lowercase();
    if needle.is_empty() {
        return Ok(vec![]);
    }
    let catalogue = catalogue(places, fetch)?;
    let mut hits: Vec<(i64, FontHit)> = families(&catalogue)
        .filter(|f| f["isOpenSource"].as_bool() == Some(true))
        .filter_map(|f| {
            let family = f["family"].as_str()?;
            family.to_lowercase().contains(&needle).then(|| {
                (
                    f["popularity"].as_i64().unwrap_or(i64::MAX),
                    FontHit {
                        family: family.to_string(),
                        category: f["category"].as_str().unwrap_or_default().to_string(),
                        weights: weights_of(f),
                    },
                )
            })
        })
        .collect();
    hits.sort_by_key(|(popularity, hit)| (*popularity, hit.family.clone()));
    Ok(hits.into_iter().take(30).map(|(_, h)| h).collect())
}

/// `Space Grotesk` → `space-grotesk`.
fn slug(family: &str) -> String {
    let mut out = String::new();
    for c in family.to_lowercase().chars() {
        if c.is_ascii_alphanumeric() {
            out.push(c);
        } else if !out.ends_with('-') && !out.is_empty() {
            out.push('-');
        }
    }
    out.trim_end_matches('-').to_string()
}

/// The `url(…)` of the latin block in Google's CSS (or the last block if none is marked).
fn latin_file(css: &str) -> Option<String> {
    let block = css
        .split("/* latin */")
        .nth(1)
        .map(|rest| rest.split('}').next().unwrap_or(rest))
        .or_else(|| css.rsplit("@font-face").next())?;
    let start = block.find("url(")? + 4;
    let end = block[start..].find(')')? + start;
    Some(block[start..end].trim_matches(['\'', '"']).to_string())
}

/// Downloads `family` (one variable file when the font has a weight axis, else the first wanted weight it has) into
/// `assets/fonts/google-<slug>.woff2`, with a licence note next to it.
///
/// Refuses (`Refused`) a name that is not in the catalogue, a font whose licence is not marked open source, and anything
/// that does not come back as a WOFF2 file from Google's file host.
pub fn download_font(
    places: &Places,
    family: &str,
    wanted: &[u32],
    fetch: Fetch,
) -> Result<DownloadedFont, AppError> {
    if family.is_empty()
        || family.len() > 60
        || !family
            .chars()
            .all(|c| c.is_alphanumeric() || " -'.+".contains(c))
    {
        return Err(AppError::new(
            ErrorKind::Refused,
            format!("not a font name: {family}"),
        ));
    }
    let catalogue = catalogue(places, fetch)?;
    let entry = families(&catalogue)
        .find(|f| {
            f["family"]
                .as_str()
                .is_some_and(|n| n.eq_ignore_ascii_case(family))
        })
        .ok_or_else(|| {
            AppError::new(
                ErrorKind::Refused,
                format!("Google Fonts has no font called {family}"),
            )
        })?;
    if entry["isOpenSource"].as_bool() != Some(true) {
        return Err(AppError::new(
            ErrorKind::Refused,
            format!("{family} is not under an open licence that allows copying it"),
        ));
    }
    let name = entry["family"].as_str().unwrap_or(family);
    let available = weights_of(entry);
    let axis = entry["axes"]
        .as_array()
        .into_iter()
        .flatten()
        .find(|a| a["tag"] == "wght");
    let (spec, weights) = match axis {
        Some(a) => {
            let (low, high) = (
                a["min"].as_f64().unwrap_or(400.0) as u32,
                a["max"].as_f64().unwrap_or(400.0) as u32,
            );
            let steps = (low.div_ceil(100)..=high / 100).map(|n| n * 100).collect();
            (format!("{low}..{high}"), steps)
        }
        None => {
            let pick = wanted
                .iter()
                .copied()
                .find(|w| available.contains(w))
                .or_else(|| available.contains(&400).then_some(400))
                .or_else(|| available.first().copied())
                .ok_or_else(|| {
                    AppError::new(ErrorKind::Refused, format!("{name} lists no weights"))
                })?;
            (pick.to_string(), vec![pick])
        }
    };
    let css_url = format!(
        "{CSS_URL}?family={}:wght@{spec}&display=swap",
        name.replace(' ', "+")
    );
    let css = String::from_utf8_lossy(&fetch(&css_url)?).into_owned();
    let file_url = latin_file(&css)
        .ok_or_else(|| AppError::new(ErrorKind::Unknown, "Google's answer named no font file"))?;
    if !file_url.starts_with(FILE_HOST) {
        return Err(AppError::new(
            ErrorKind::Refused,
            format!("unexpected download address: {file_url}"),
        ));
    }
    let bytes = fetch(&file_url)?;
    if bytes.get(..4) != Some(b"wOF2") {
        return Err(AppError::new(
            ErrorKind::Refused,
            "the downloaded file is not a WOFF2 font",
        ));
    }
    let id = format!("google-{}", slug(name));
    let fonts = places.app_dir().join("assets").join("fonts");
    write_atomic(&fonts.join(format!("{id}.woff2")), &bytes)?;
    let note = format!(
        "{name}\nSource: Google Fonts (https://fonts.google.com/specimen/{})\nLicence: open source; Google Fonts lists it as free to use and copy (SIL OFL, Apache 2.0 or Ubuntu Font Licence).\n",
        name.replace(' ', "+")
    );
    write_atomic(&fonts.join(format!("{id}.licence.txt")), note.as_bytes())?;
    Ok(DownloadedFont {
        id: id.clone(),
        family: name.to_string(),
        source: "google",
        file: format!("assets/fonts/{id}.woff2"),
        weights,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::cell::RefCell;

    const CATALOGUE: &str = r#"{"familyMetadataList":[
      {"family":"Lobster","category":"Display","isOpenSource":true,"popularity":144,"axes":[],"fonts":{"400":{}}},
      {"family":"Space Grotesk","category":"Sans Serif","isOpenSource":true,"popularity":50,"axes":[{"tag":"wght","min":300.0,"max":700.0}],"fonts":{"300":{},"400":{},"700":{}}},
      {"family":"Secret Brand","category":"Sans Serif","isOpenSource":false,"popularity":1,"axes":[],"fonts":{"400":{}}},
      {"family":"Pacifico","category":"Handwriting","isOpenSource":true,"popularity":30,"axes":[],"fonts":{"400":{},"400i":{}}}]}"#;
    const CSS: &str = "/* latin-ext */\n@font-face { src: url(https://fonts.gstatic.com/s/x/ext.woff2) format('woff2'); }\n/* latin */\n@font-face {\n  src: url(https://fonts.gstatic.com/s/x/latin.woff2) format('woff2');\n}\n";

    fn places(name: &str) -> (Places, std::path::PathBuf) {
        let dir = std::env::temp_dir().join(format!("ts-google-{name}-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        let places =
            Places::from_env(|n| (n == "THEME_STUDIO_DATA_DIR").then(|| dir.clone().into()))
                .unwrap();
        (places, dir)
    }

    /// A fake Google that records every URL asked for.
    fn google(asked: &RefCell<Vec<String>>) -> impl Fn(&str) -> Result<Vec<u8>, AppError> + '_ {
        move |url| {
            asked.borrow_mut().push(url.to_string());
            if url == CATALOGUE_URL {
                Ok(CATALOGUE.as_bytes().to_vec())
            } else if url.starts_with(CSS_URL) {
                Ok(CSS.as_bytes().to_vec())
            } else if url.ends_with("latin.woff2") {
                Ok(b"wOF2-font-bytes".to_vec())
            } else {
                Err(AppError::new(ErrorKind::Offline, "no route"))
            }
        }
    }

    #[test]
    fn search_finds_open_fonts_by_name_most_popular_first() {
        let (places, dir) = places("search");
        let asked = RefCell::new(vec![]);
        let hits = search_fonts(&places, "  s", &google(&asked)).unwrap();
        let names: Vec<&str> = hits.iter().map(|h| h.family.as_str()).collect();
        // "Secret Brand" matches "s" but is not open source; Pacifico has no "s"; popularity 50 beats 144.
        assert_eq!(names, ["Space Grotesk", "Lobster"]);
        assert_eq!(hits[0].weights, [300, 400, 700]);
        assert_eq!(search_fonts(&places, "", &google(&asked)).unwrap(), []);
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn the_catalogue_is_kept_so_search_works_offline_afterwards() {
        let (places, dir) = places("cache");
        let asked = RefCell::new(vec![]);
        search_fonts(&places, "lob", &google(&asked)).unwrap();
        let offline = |_: &str| Err(AppError::new(ErrorKind::Offline, "unplugged"));
        assert_eq!(
            search_fonts(&places, "lob", &offline).unwrap()[0].family,
            "Lobster"
        );
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn offline_with_no_saved_catalogue_says_offline() {
        let (places, dir) = places("offline");
        let offline = |_: &str| Err(AppError::new(ErrorKind::Offline, "unplugged"));
        assert_eq!(
            search_fonts(&places, "lob", &offline).unwrap_err().kind,
            ErrorKind::Offline
        );
        assert!(!dir.join("ThemeStudio/cache/google-fonts.json").exists());
        let _ = std::fs::remove_dir_all(dir);
    }

    #[test]
    fn downloads_a_variable_font_as_one_file_with_its_licence_note() {
        let (places, dir) = places("variable");
        let asked = RefCell::new(vec![]);
        let font = download_font(&places, "space grotesk", &[400], &google(&asked)).unwrap();
        assert_eq!(font.id, "google-space-grotesk");
        assert_eq!(font.file, "assets/fonts/google-space-grotesk.woff2");
        assert_eq!(font.weights, [300, 400, 500, 600, 700]);
        assert!(
            asked
                .borrow()
                .iter()
                .any(|u| u.contains("family=Space+Grotesk:wght@300..700"))
        );
        let base = dir.join("ThemeStudio/assets/fonts");
        assert_eq!(
            std::fs::read(base.join("google-space-grotesk.woff2")).unwrap(),
            b"wOF2-font-bytes"
        );
        assert!(
            std::fs::read_to_string(base.join("google-space-grotesk.licence.txt"))
                .unwrap()
                .contains("open source")
        );
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn a_static_font_takes_the_first_wanted_weight_it_has() {
        let (places, dir) = places("static");
        let asked = RefCell::new(vec![]);
        let font = download_font(&places, "Pacifico", &[700, 400], &google(&asked)).unwrap();
        assert_eq!(font.weights, [400]);
        assert!(
            asked
                .borrow()
                .iter()
                .any(|u| u.contains("Pacifico:wght@400&"))
        );
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn refuses_fonts_that_are_not_open_unknown_or_oddly_named() {
        let (places, dir) = places("refuse");
        let asked = RefCell::new(vec![]);
        for name in ["Secret Brand", "No Such Font", "Evil\"; }", ""] {
            let e = download_font(&places, name, &[400], &google(&asked)).unwrap_err();
            assert_eq!(e.kind, ErrorKind::Refused, "{name}");
        }
        assert!(!dir.join("ThemeStudio/assets/fonts").exists());
        let _ = std::fs::remove_dir_all(dir);
    }

    #[test]
    fn refuses_a_file_from_another_host_or_not_a_font() {
        let (places, dir) = places("host");
        let elsewhere = |url: &str| {
            if url == CATALOGUE_URL {
                Ok(CATALOGUE.as_bytes().to_vec())
            } else if url.starts_with(CSS_URL) {
                Ok(b"/* latin */ @font-face { src: url(https://evil.example/x.woff2); }".to_vec())
            } else {
                Ok(b"MZ".to_vec())
            }
        };
        assert_eq!(
            download_font(&places, "Lobster", &[400], &elsewhere)
                .unwrap_err()
                .kind,
            ErrorKind::Refused
        );
        let not_a_font = |url: &str| {
            if url == CATALOGUE_URL {
                Ok(CATALOGUE.as_bytes().to_vec())
            } else if url.starts_with(CSS_URL) {
                Ok(CSS.as_bytes().to_vec())
            } else {
                Ok(b"<html>".to_vec())
            }
        };
        assert_eq!(
            download_font(&places, "Lobster", &[400], &not_a_font)
                .unwrap_err()
                .kind,
            ErrorKind::Refused
        );
        std::fs::remove_dir_all(dir).unwrap();
    }

    /// Needs the internet, so it only runs on request: `cargo test -- --ignored live_google`.
    #[test]
    #[ignore = "talks to the real Google Fonts"]
    fn live_google_search_and_download() {
        let (places, dir) = places("live");
        let hits = search_fonts(&places, "lobster", &fetch_online).unwrap();
        assert!(hits.iter().any(|h| h.family == "Lobster"));
        let font = download_font(&places, "Lobster", &[400], &fetch_online).unwrap();
        let bytes = std::fs::read(dir.join("ThemeStudio").join(&font.file)).unwrap();
        assert_eq!(&bytes[..4], b"wOF2");
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn slug_and_css_parsing() {
        assert_eq!(slug("M PLUS 1p"), "m-plus-1p");
        assert_eq!(slug("  A--B "), "a-b");
        assert_eq!(
            latin_file(CSS).unwrap(),
            "https://fonts.gstatic.com/s/x/latin.woff2"
        );
        assert_eq!(
            latin_file("@font-face { src: url('https://fonts.gstatic.com/a.woff2'); }").unwrap(),
            "https://fonts.gstatic.com/a.woff2"
        );
        assert_eq!(latin_file("nothing here"), None);
    }
}
