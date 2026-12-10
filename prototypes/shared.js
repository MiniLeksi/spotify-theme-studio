// Theme Studio design prototypes: shared helpers (I-002 U-09).
// THROWAWAY prototype code: it only has to look right for the owner to choose a direction.
// The real colour engine is written test-first in src/engine/ and enforces the readability rules;
// these quick formulas do NOT (they're close, not guaranteed).

/** Parse "#rrggbb" into OKLCH {l, c, h}. Same maths the engine will use (Björn Ottosson's OKLab). */
export function hexToOklch(hex) {
  const n = parseInt(hex.slice(1), 16);
  const lin = (v) => {
    v /= 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const r = lin((n >> 16) & 255), g = lin((n >> 8) & 255), b = lin(n & 255);
  const l_ = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m_ = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s_ = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const A = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const B = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;
  return { l: L, c: Math.hypot(A, B), h: ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360 };
}

const ok = (l, c, h) => `oklch(${l.toFixed(3)} ${c.toFixed(3)} ${h.toFixed(1)})`;

/**
 * A scheme "flavour" = a table of target lightness (L) and chroma share per role.
 * deep:  near-black surfaces with just a hint of the colour (closest to stock Spotify)
 * rich:  surfaces clearly in the colour, like a tinted room
 * light: pale surfaces, dark text
 */
const FLAVOURS = {
  deep: { main: [0.17, 0.12], sidebar: [0.12, 0.1], elev: [0.24, 0.14], hi: [0.28, 0.16], text: [0.97, 0.03], sub: [0.74, 0.06], player: [0.14, 0.1] },
  rich: { main: [0.26, 0.55], sidebar: [0.19, 0.5], elev: [0.33, 0.55], hi: [0.38, 0.6], text: [0.97, 0.05], sub: [0.8, 0.15], player: [0.21, 0.5] },
  light: { main: [0.96, 0.08], sidebar: [0.91, 0.12], elev: [0.99, 0.05], hi: [0.88, 0.16], text: [0.22, 0.08], sub: [0.45, 0.1], player: [0.92, 0.12] },
};

/** Build the CSS variables (named like Spicetify's color.ini roles) for a seed colour and flavour. */
export function makeScheme(seedHex, flavour = 'deep') {
  const { l, c, h } = hexToOklch(seedHex);
  const f = FLAVOURS[flavour];
  const role = ([L, share]) => ok(L, Math.min(c, 0.2) * share, h);
  // The accent keeps the seed's own colour, only its lightness is nudged so it stands out from the surfaces.
  const light = flavour === 'light';
  const accentL = light ? Math.min(l, 0.55) : Math.max(l, 0.68);
  const accent = ok(accentL, c, h);
  return {
    '--text': role(f.text),
    '--subtext': role(f.sub),
    '--main': role(f.main),
    '--main-elevated': role(f.elev),
    '--highlight': role(f.hi),
    '--sidebar': role(f.sidebar),
    '--player': role(f.player),
    '--button': accent,
    '--button-fg': accentL > 0.62 ? '#0b0b0b' : '#ffffff',
    '--seed-h': h.toFixed(1),
    '--seed-c': c.toFixed(3),
  };
}

export function applyVars(el, vars) {
  for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v);
}

/**
 * A Spotify look-alike: frame, library, main view (header, shortcut tiles, a card row, tracks), right panel, player bar.
 * Everything is coloured by the variables above, so one function serves every page.
 * `albumArtAreas`: 'spotify' keeps album-art-coloured headers like real Spotify; 'theme' paints them in theme colours.
 */
export function spotifyMock({ albumArtAreas = 'spotify', compact = false } = {}) {
  const el = document.createElement('div');
  el.className = 'sp' + (compact ? ' sp--compact' : '');
  el.dataset.art = albumArtAreas;
  const tiles = ['Liked Songs', 'Night Drive', 'dead inside ^_^', 'Lil Peep mix', 'Rammstein', 'Daily Mix 2']
    .map((t, i) => `<div class="sp-tile" data-part="tiles"><i style="--i:${i}"></i><b data-part="tile-titles">${t}</b></div>`).join('');
  const cards = ['Daily Mix 1', 'Daily Mix 2', 'Daily Mix 3', 'Daily Mix 4']
    .map((t, i) => `<div class="sp-card" data-part="cards"><i style="--i:${i + 2}"></i><b data-part="card-titles">${t}</b><span data-part="artist-names">Kittie, HIM and more</span></div>`).join('');
  const rows = [['Join Me in Death', 'HIM', '3:38'], ['Star Shopping', 'Lil Peep', '2:22'], ['Sonne', 'Rammstein', '4:32']]
    .map(([t, a, d], i) => `<div class="sp-row${i === 1 ? ' is-playing' : ''}"><span>${i + 1}</span><i style="--i:${i + 4}"></i><div><b data-part="song-titles">${t}</b><small data-part="artist-names">${a}</small></div><em data-part="durations">${d}</em></div>`).join('');
  el.innerHTML = `
    <div class="sp-top"><span class="sp-dot" data-part="round-buttons"></span><div class="sp-search" data-part="search-box">What do you want to play?</div></div>
    <aside class="sp-lib" data-part="panels"><b data-part="headings">Your Library</b><div class="sp-chips"><span class="on" data-part="chips">Playlists</span><span data-part="chips">Artists</span></div>
      ${['Liked Songs', 'dead inside ^_^', 'Come Over When…', 'Kittie'].map((t, i) => `<div class="sp-libitem"><i style="--i:${i}"></i><div><b data-part="library-names">${t}</b><small data-part="artist-names">Playlist</small></div></div>`).join('')}
    </aside>
    <main class="sp-main" data-part="panels"><div class="sp-header"><h3 data-part="big-headings">Good evening</h3></div><div class="sp-tiles">${tiles}</div>
      <h4 data-part="headings">Made for you</h4><div class="sp-cards">${cards}</div><div class="sp-rows">${rows}</div></main>
    <aside class="sp-np" data-part="panels"><div class="sp-np-art"><i style="--i:5"></i><b data-part="song-titles">Star Shopping</b><small data-part="artist-names">Lil Peep</small></div><div class="sp-lyrics" data-part="lyrics">I'm just thinkin' 'bout your love…</div></aside>
    <footer class="sp-player" data-part="player-bar"><div class="sp-now"><i style="--i:5"></i><div><b data-part="song-titles">Star Shopping</b><small data-part="artist-names">Lil Peep</small></div></div>
      <div class="sp-controls"><span class="sp-play" data-part="play-button">▶</span><div class="sp-bar"><div></div></div></div><div class="sp-vol"><div></div></div></footer>`;
  return el;
}

/** A synthetic "photo" (dusk sky, sun, hills, city lights) drawn on a canvas, so the prototypes need no real photos. */
export function samplePhotoDataUrl(w = 1200, h = 750) {
  const cv = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const g = cv.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#1b1f4b'); sky.addColorStop(0.45, '#b4436c'); sky.addColorStop(0.7, '#f4a259'); sky.addColorStop(1, '#2b1d2f');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffd58a'; g.beginPath(); g.arc(w * 0.68, h * 0.58, h * 0.11, 0, Math.PI * 2); g.fill();
  const hill = (y, col, amp, f) => {
    g.fillStyle = col; g.beginPath(); g.moveTo(0, h);
    for (let x = 0; x <= w; x += 10) g.lineTo(x, y + Math.sin(x * f) * amp + Math.sin(x * f * 2.7) * amp * 0.4);
    g.lineTo(w, h); g.fill();
  };
  hill(h * 0.68, '#4a2340', 26, 0.006); hill(h * 0.78, '#2a1530', 20, 0.009); hill(h * 0.88, '#140b1c', 14, 0.013);
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 140; i++) { g.fillStyle = `rgba(255,${200 + rnd() * 55 | 0},140,${0.5 + rnd() * 0.5})`; g.fillRect(rnd() * w, h * 0.86 + rnd() * h * 0.12, 3, 3); }
  return cv.toDataURL('image/jpeg', 0.9);
}
