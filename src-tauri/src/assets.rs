//! Reading files back out of Morphfy JS Atelier's data folder as data URIs, for the engine's `RenderAssets`
//! (fonts now, photos and icons later). Only `assets/…` and `images/…` can be read, never anything else on the PC.

use crate::error::{AppError, ErrorKind};
use crate::places::Places;
use std::path::PathBuf;

const TABLE: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

/// Standard base64 with padding.
///
/// ```
/// assert_eq!(theme_studio_lib::assets::base64(b"Man"), "TWFu");
/// assert_eq!(theme_studio_lib::assets::base64(b"Ma"), "TWE=");
/// ```
pub fn base64(bytes: &[u8]) -> String {
    let mut out = String::with_capacity(bytes.len().div_ceil(3) * 4);
    for chunk in bytes.chunks(3) {
        let n = (u32::from(chunk[0]) << 16)
            | (u32::from(*chunk.get(1).unwrap_or(&0)) << 8)
            | u32::from(*chunk.get(2).unwrap_or(&0));
        out.push(TABLE[(n >> 18) as usize & 63] as char);
        out.push(TABLE[(n >> 12) as usize & 63] as char);
        out.push(if chunk.len() > 1 {
            TABLE[(n >> 6) as usize & 63] as char
        } else {
            '='
        });
        out.push(if chunk.len() > 2 {
            TABLE[n as usize & 63] as char
        } else {
            '='
        });
    }
    out
}

fn mime(extension: &str) -> Option<&'static str> {
    Some(match extension {
        "woff2" => "font/woff2",
        "woff" => "font/woff",
        "ttf" => "font/ttf",
        "otf" => "font/otf",
        "jpg" | "jpeg" => "image/jpeg",
        "png" => "image/png",
        "webp" => "image/webp",
        "svg" => "image/svg+xml",
        _ => return None,
    })
}

/// The file for a data-folder path such as `assets/fonts/inter.woff2`, or a `Refused` error. Plain names only: no `..`,
/// no drive, no backslash, and only under `assets/` or `images/` (the same rule as the theme file format).
pub fn resolve(places: &Places, relative: &str) -> Result<PathBuf, AppError> {
    let mut parts = relative.split('/');
    let root = parts.next().unwrap_or_default();
    let rest: Vec<&str> = parts.collect();
    let plain = |s: &&str| {
        !s.is_empty()
            && !s.contains("..")
            && !s.starts_with('.')
            && s.chars()
                .all(|c| c.is_ascii_alphanumeric() || "_-.".contains(c))
    };
    if !(root == "assets" || root == "images") || rest.is_empty() || !rest.iter().all(plain) {
        return Err(AppError::new(
            ErrorKind::Refused,
            format!("not a file Morphfy JS Atelier may read: {relative}"),
        ));
    }
    Ok(rest
        .iter()
        .fold(places.app_dir().join(root), |p, s| p.join(s)))
}

/// Reads `relative` as `data:<type>;base64,…`.
///
/// ```no_run
/// # use theme_studio_lib::{assets::read_asset, places::Places};
/// # let places = Places::from_env(|_| Some("D:/tmp".into())).unwrap();
/// let uri = read_asset(&places, "assets/fonts/inter.woff2").unwrap();
/// assert!(uri.starts_with("data:font/woff2;base64,"));
/// ```
pub fn read_asset(places: &Places, relative: &str) -> Result<String, AppError> {
    let path = resolve(places, relative)?;
    let extension = path
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or_default()
        .to_ascii_lowercase();
    let kind = mime(&extension).ok_or_else(|| {
        AppError::new(ErrorKind::Refused, format!("unknown file type: {relative}"))
    })?;
    let bytes = std::fs::read(&path).map_err(|e| AppError::file(&path, &e))?;
    Ok(format!("data:{kind};base64,{}", base64(&bytes)))
}

/// The biggest picture `save_image` accepts (the window already shrinks it to a JPEG of at most 1920 px).
pub const MAX_IMAGE_BYTES: usize = 8 * 1024 * 1024;

/// Standard base64 back to bytes. Whitespace is skipped; anything else outside the alphabet is an error.
///
/// ```
/// assert_eq!(theme_studio_lib::assets::decode_base64("TWFu").unwrap(), b"Man");
/// assert!(theme_studio_lib::assets::decode_base64("TW!u").is_none());
/// ```
pub fn decode_base64(text: &str) -> Option<Vec<u8>> {
    let mut out = Vec::with_capacity(text.len() / 4 * 3);
    let mut bits: u32 = 0;
    let mut count = 0;
    let mut padding = 0;
    for c in text.bytes() {
        if c.is_ascii_whitespace() {
            continue;
        }
        if c == b'=' {
            padding += 1;
            continue;
        }
        if padding > 0 {
            return None;
        }
        let v = TABLE.iter().position(|&t| t == c)? as u32;
        bits = (bits << 6) | v;
        count += 1;
        if count == 4 {
            out.extend_from_slice(&[(bits >> 16) as u8, (bits >> 8) as u8, bits as u8]);
            bits = 0;
            count = 0;
        }
    }
    match (count, padding) {
        (0, 0) => {}
        (2, 0 | 2) => out.push((bits >> 4) as u8),
        (3, 0 | 1) => out.extend_from_slice(&[(bits >> 10) as u8, (bits >> 2) as u8]),
        _ => return None,
    }
    Some(out)
}

const K: [u32; 64] = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

/// SHA-256 of `data` as 64 lower-case hex characters (written here so the app needs no extra library).
///
/// ```
/// assert_eq!(
///     theme_studio_lib::assets::sha256_hex(b"abc"),
///     "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
/// );
/// ```
pub fn sha256_hex(data: &[u8]) -> String {
    let mut h: [u32; 8] = [
        0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab,
        0x5be0cd19,
    ];
    let mut message = data.to_vec();
    message.push(0x80);
    while message.len() % 64 != 56 {
        message.push(0);
    }
    message.extend_from_slice(&((data.len() as u64) * 8).to_be_bytes());
    for block in message.chunks(64) {
        let mut w = [0u32; 64];
        for (i, word) in block.chunks(4).enumerate() {
            w[i] = u32::from_be_bytes([word[0], word[1], word[2], word[3]]);
        }
        for i in 16..64 {
            let s0 = w[i - 15].rotate_right(7) ^ w[i - 15].rotate_right(18) ^ (w[i - 15] >> 3);
            let s1 = w[i - 2].rotate_right(17) ^ w[i - 2].rotate_right(19) ^ (w[i - 2] >> 10);
            w[i] = w[i - 16]
                .wrapping_add(s0)
                .wrapping_add(w[i - 7])
                .wrapping_add(s1);
        }
        let [mut a, mut b, mut c, mut d, mut e, mut f, mut g, mut hh] = h;
        for i in 0..64 {
            let s1 = e.rotate_right(6) ^ e.rotate_right(11) ^ e.rotate_right(25);
            let ch = (e & f) ^ (!e & g);
            let t1 = hh
                .wrapping_add(s1)
                .wrapping_add(ch)
                .wrapping_add(K[i])
                .wrapping_add(w[i]);
            let s0 = a.rotate_right(2) ^ a.rotate_right(13) ^ a.rotate_right(22);
            let maj = (a & b) ^ (a & c) ^ (b & c);
            let t2 = s0.wrapping_add(maj);
            hh = g;
            g = f;
            f = e;
            e = d.wrapping_add(t1);
            d = c;
            c = b;
            b = a;
            a = t1.wrapping_add(t2);
        }
        for (slot, v) in h.iter_mut().zip([a, b, c, d, e, f, g, hh]) {
            *slot = slot.wrapping_add(v);
        }
    }
    h.iter().map(|v| format!("{v:08x}")).collect()
}

/// Saves a picture the window already shrank to a JPEG (given as base64) as `images/<sha256>.jpg` in the data folder and
/// returns that relative path. The same picture always gives the same name, so saving twice writes one file. Anything
/// that is not a JPEG, or is too big, is refused: the file name is made from the bytes, never from anything typed.
///
/// ```no_run
/// # use theme_studio_lib::{assets::save_image, places::Places};
/// # let places = Places::from_env(|_| Some("D:/tmp".into())).unwrap();
/// let path = save_image(&places, "/9j/4AAQSkZJRgABAQ").unwrap();
/// assert!(path.starts_with("images/") && path.ends_with(".jpg"));
/// ```
pub fn save_image(places: &Places, jpeg_base64: &str) -> Result<String, AppError> {
    let bytes = decode_base64(jpeg_base64)
        .ok_or_else(|| AppError::new(ErrorKind::Refused, "the picture is not valid base64"))?;
    if bytes.len() > MAX_IMAGE_BYTES {
        return Err(AppError::new(
            ErrorKind::Refused,
            format!("the picture is too big ({} bytes)", bytes.len()),
        ));
    }
    if !bytes.starts_with(&[0xff, 0xd8, 0xff]) {
        return Err(AppError::new(
            ErrorKind::Refused,
            "the picture is not a JPEG",
        ));
    }
    let relative = format!("images/{}.jpg", sha256_hex(&bytes));
    let target = resolve(places, &relative)?;
    if !target.exists() {
        if let Some(folder) = target.parent() {
            std::fs::create_dir_all(folder).map_err(|e| AppError::file(folder, &e))?;
        }
        crate::files::write_atomic(&target, &bytes)?;
    }
    Ok(relative)
}

/// The biggest picture file accepted as an icon (SVG, PNG or WebP).
pub const MAX_ICON_BYTES: usize = 1024 * 1024;

/// Saves an icon the owner chose (uploaded, or found online) as `assets/icons/<sha256>.<kind>` and returns that relative path.
/// `kind` is `svg`, `png` or `webp` and must match what the bytes really are. The page cleans an SVG with the engine's
/// `sanitiseSvg` first; as a second lock this refuses any SVG that still mentions a script or a `javascript:` address.
///
/// ```no_run
/// # use theme_studio_lib::{assets::save_icon_file, places::Places};
/// # let places = Places::from_env(|_| Some("D:/tmp".into())).unwrap();
/// let path = save_icon_file(&places, "PHN2Zy8+", "svg").unwrap();
/// assert!(path.starts_with("assets/icons/") && path.ends_with(".svg"));
/// ```
pub fn save_icon_file(places: &Places, base64: &str, kind: &str) -> Result<String, AppError> {
    let refuse = |why: &str| AppError::new(ErrorKind::Refused, why.to_owned());
    let bytes = decode_base64(base64).ok_or_else(|| refuse("the picture is not valid base64"))?;
    if bytes.len() > MAX_ICON_BYTES {
        return Err(refuse("the picture is too big"));
    }
    let genuine = match kind {
        "png" => bytes.starts_with(&[0x89, b'P', b'N', b'G']),
        "webp" => bytes.len() > 12 && &bytes[..4] == b"RIFF" && &bytes[8..12] == b"WEBP",
        "svg" => std::str::from_utf8(&bytes).is_ok_and(|text| {
            let lower = text.to_ascii_lowercase();
            lower.contains("<svg") && !lower.contains("<script") && !lower.contains("javascript:")
        }),
        _ => return Err(refuse("only SVG, PNG and WebP pictures can be icons")),
    };
    if !genuine {
        return Err(refuse("the file is not the kind of picture it says it is"));
    }
    let relative = format!("assets/icons/{}.{kind}", sha256_hex(&bytes));
    let target = resolve(places, &relative)?;
    if !target.exists() {
        crate::files::write_atomic(&target, &bytes)?;
    }
    Ok(relative)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn saves_an_icon_under_its_hash_and_reads_it_back() {
        let (p, dir) = places("icon-save");
        let svg = "<svg viewBox=\"0 0 24 24\"><path d=\"M0 0\"/></svg>";
        let path = save_icon_file(&p, &base64(svg.as_bytes()), "svg").unwrap();
        assert!(
            path.starts_with("assets/icons/") && path.ends_with(".svg"),
            "{path}"
        );
        assert_eq!(
            path,
            save_icon_file(&p, &base64(svg.as_bytes()), "svg").unwrap()
        );
        assert!(
            read_asset(&p, &path)
                .unwrap()
                .starts_with("data:image/svg+xml;base64,")
        );
        let png = [0x89, b'P', b'N', b'G', 1, 2, 3];
        assert!(
            save_icon_file(&p, &base64(&png), "png")
                .unwrap()
                .ends_with(".png")
        );
        let mut webp = b"RIFF\0\0\0\0WEBPVP8 ".to_vec();
        webp.extend_from_slice(&[0; 8]);
        assert!(
            save_icon_file(&p, &base64(&webp), "webp")
                .unwrap()
                .ends_with(".webp")
        );
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn refuses_icons_that_lie_about_their_kind_or_could_run_code() {
        let (p, dir) = places("icon-refuse");
        let refused = |bytes: &[u8], kind: &str| {
            save_icon_file(&p, &base64(bytes), kind).unwrap_err().kind == ErrorKind::Refused
        };
        assert!(refused(b"<svg><script>x()</script></svg>", "svg"));
        assert!(refused(b"<svg><a href=\"JavaScript:x()\"/></svg>", "svg"));
        assert!(refused(b"just text", "svg"));
        assert!(refused(b"<svg/>", "png"));
        assert!(refused(&[0x89, b'P', b'N', b'G'], "webp"));
        assert!(refused(b"<svg/>", "exe"));
        assert!(refused(&[0xff, 0xfe, 0x00], "svg"));
        assert!(refused(&vec![0x89; MAX_ICON_BYTES + 1], "png"));
        assert!(save_icon_file(&p, "not base64!", "svg").is_err());
        assert!(
            !dir.join("ThemeStudio")
                .join("assets")
                .join("icons")
                .exists()
        );
        std::fs::remove_dir_all(dir).unwrap();
    }

    fn places(name: &str) -> (Places, PathBuf) {
        let dir = std::env::temp_dir().join(format!("ts-assets-{name}-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        let places =
            Places::from_env(|n| (n == "THEME_STUDIO_DATA_DIR").then(|| dir.clone().into()))
                .unwrap();
        (places, dir)
    }

    #[test]
    fn base64_matches_the_standard_examples() {
        assert_eq!(base64(b""), "");
        assert_eq!(base64(b"f"), "Zg==");
        assert_eq!(base64(b"fo"), "Zm8=");
        assert_eq!(base64(b"foo"), "Zm9v");
        assert_eq!(base64(b"foobar"), "Zm9vYmFy");
        assert_eq!(base64(&[0xfb, 0xff]), "+/8=");
    }

    #[test]
    fn reads_a_font_as_a_data_uri() {
        let (places, dir) = places("read");
        let file = dir.join("ThemeStudio/assets/fonts/a.woff2");
        std::fs::create_dir_all(file.parent().unwrap()).unwrap();
        std::fs::write(&file, b"foo").unwrap();
        assert_eq!(
            read_asset(&places, "assets/fonts/a.woff2").unwrap(),
            "data:font/woff2;base64,Zm9v"
        );
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn refuses_paths_that_leave_the_data_folder() {
        let (places, dir) = places("refuse");
        for bad in [
            "../secret.txt",
            "assets/../../x.woff2",
            "assets/fonts/..\\x.woff2",
            "C:/Windows/win.ini",
            "/etc/passwd",
            "assets",
            "assets//a.woff2",
            "other/a.woff2",
            "assets/.hidden.woff2",
        ] {
            let e = read_asset(&places, bad).unwrap_err();
            assert_eq!(e.kind, ErrorKind::Refused, "{bad}");
        }
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn refuses_unknown_file_types_and_reports_missing_files() {
        let (places, dir) = places("types");
        assert_eq!(
            read_asset(&places, "assets/a.exe").unwrap_err().kind,
            ErrorKind::Refused
        );
        assert_eq!(
            read_asset(&places, "assets/a.woff2").unwrap_err().kind,
            ErrorKind::FileIo
        );
        std::fs::remove_dir_all(dir).unwrap();
    }
    #[test]
    fn base64_round_trips_and_rejects_junk() {
        for sample in [
            &b""[..],
            b"f",
            b"fo",
            b"foo",
            b"foobar",
            &[0xfb, 0xff, 0x00, 0x10],
        ] {
            assert_eq!(decode_base64(&base64(sample)).unwrap(), sample);
        }
        assert_eq!(decode_base64("Zm9v\nYmFy").unwrap(), b"foobar");
        for bad in ["Zm9v!", "Z", "Zm9=v", "Zg=x"] {
            assert!(decode_base64(bad).is_none(), "{bad}");
        }
    }

    #[test]
    fn sha256_matches_the_published_vectors() {
        assert_eq!(
            sha256_hex(b""),
            "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
        );
        assert_eq!(
            sha256_hex(b"abc"),
            "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
        );
        assert_eq!(
            sha256_hex(b"abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq"),
            "248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1"
        );
        let million = vec![b'a'; 1_000_000];
        assert_eq!(
            sha256_hex(&million),
            "cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0"
        );
    }

    #[test]
    fn saves_a_jpeg_under_its_hash_once_and_reads_it_back() {
        let (places, dir) = places("image");
        let jpeg = [0xff, 0xd8, 0xff, 0xe0, 1, 2, 3];
        let path = save_image(&places, &base64(&jpeg)).unwrap();
        assert_eq!(path, format!("images/{}.jpg", sha256_hex(&jpeg)));
        assert_eq!(save_image(&places, &base64(&jpeg)).unwrap(), path);
        let uri = read_asset(&places, &path).unwrap();
        assert_eq!(uri, format!("data:image/jpeg;base64,{}", base64(&jpeg)));
        assert_eq!(
            std::fs::read_dir(dir.join("ThemeStudio/images"))
                .unwrap()
                .count(),
            1
        );
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn refuses_pictures_that_are_not_jpegs_or_are_too_big() {
        let (places, dir) = places("image-bad");
        for bad in [
            base64(b"GIF89a not a jpeg"),
            base64(&[0xff, 0xd8]),
            "not base64!".to_string(),
            base64(&[]),
        ] {
            assert_eq!(
                save_image(&places, &bad).unwrap_err().kind,
                ErrorKind::Refused
            );
        }
        let mut huge = vec![0xff, 0xd8, 0xff];
        huge.resize(MAX_IMAGE_BYTES + 1, 0);
        assert_eq!(
            save_image(&places, &base64(&huge)).unwrap_err().kind,
            ErrorKind::Refused
        );
        assert!(!dir.join("ThemeStudio/images").exists());
        std::fs::remove_dir_all(dir).unwrap();
    }
}
