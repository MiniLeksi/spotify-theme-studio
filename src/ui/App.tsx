// The studio window (docs/explanation/visual-design.md, I-015): one page with the menus in a column on the left (each drops open and
// folds away) and one Spotify preview in the middle that shows the changes of every menu at once. Settings is the only other page.
// Everything the owner reads comes from messages.ts.

import { useEffect, useMemo, useRef, useState } from 'react';
import type { Adapters, AppError, AppErrorKind, Environment, LastApply, UpdateInfo, WindowControls } from '../adapters';
import { usedFonts } from '../engine/fonts';
import { PARTS, type PartId } from '../engine/parts';
import { enforcePartReadability } from '../engine/partStyles';
import { renderSpicetifyTheme } from '../engine/render';
import { serialiseTheme, type FontRef, type PartStyle, type Theme } from '../engine/theme';
import { previewFontFaces } from './fontFaces';
import {
  normaliseHex,
  oneColourDesign,
  START_CHOICE,
  withButtons,
  withGradient,
  withoutTemplateGradient,
  withMenus,
  withHoverLabels,
  withParts,
  type OneColourChoice,
} from './design';
import {
  APP_TITLE,
  ERROR_MESSAGES,
  APP_UPDATE_TEXT,
  UPDATED_TEXT,
  COMPARE_TEXT,
  HOME_TEXT,
  BUTTONS_TEXT,
  GRADIENT_TEXT,
  MENUS_TEXT,
  PHOTO_TEXT,
  SETTINGS_TEXT,
  STUDIO_TEXT,
  TEMPLATES_TEXT,
  SPICETIFY_INSTALL_COMMAND,
  statusLines,
  appVersionLine,
  TEXT,
  DESIGNS_TEXT,
} from './messages';
import { Compare } from './screens/Compare';
import { extractPalette } from '../engine/extract';
import { applyTemplateLayer, type TemplateLayer } from '../engine/mix';
import { TEMPLATES } from '../engine/templates';
import { previewProps } from './previewProps';
import { previewWallpaper } from './previewWallpaper';
import { DesignPicture } from './screens/DesignPicture';
import { LastApplied } from './screens/LastApplied';
import { DockSection } from './DockSection';
import { PhotoScreen } from './screens/Photo';
import {
  checkPhotoFile,
  DEFAULT_PHOTO_SETTINGS,
  photoDesign,
  withImage,
  type LoadedPhoto,
  type PhotoProblem,
  type PhotoReader,
  type PhotoSettings,
} from './photo';
import { Inspector } from './screens/Inspector';
import { MyDesigns } from './screens/MyDesigns';
import { ColourPicks } from './screens/ColourPicks';
import { PanelResizer } from './screens/PanelResizer';
import { PartMix } from './screens/PartMix';
import { Settings } from './screens/Settings';
import { Templates } from './screens/Templates';
import { choiceOf, newDesignId, readSaved, renamed, savedDesign, updatedDesign, type SavedEntry } from './myDesigns';
import {
  loadFavourites,
  rememberColour,
  saveFavourites,
  toggleColour,
  toggleFont,
  type Favourites,
} from './favourites';
import { loadLastApplied, saveLastApplied } from './lastApplied';
import { loadSettings, saveSettings, settingsVariables, type AppSettings } from './appSettings';
import { SpotifyPreview } from './SpotifyPreview';
import type { SoundPlayer } from './sounds';
import { Glyph } from './glyphs';
import { TitleBar } from './TitleBar';
import { stepZoom } from './zoom';
import { Welcome } from './Welcome';
import { EnvironmentGuide } from './screens/EnvironmentGuide';
import { Icons } from './screens/Icons';
import { Buttons } from './screens/Buttons';
import { Menus } from './screens/Menus';
import { GradientControls } from './screens/Gradient';
import type { Gradient } from '../engine/gradient';
import type { ButtonLook } from '../engine/buttons';
import type { HoverLabelStyle, MenuLook } from '../engine/menus';
import type { IconPainter } from './iconPainter';
import { iconDataUri, parsePackAsset, previewIcons } from './iconPacks';
import { ICON_IDS, type IconId } from '../engine/icons';
import './app.css';
import './studio.css';

type Apply =
  | { state: 'idle' }
  | { state: 'applying' }
  | { state: 'done' }
  | { state: 'failed'; error: AppError }
  // The engine refused to write the design (too big for Spotify, a missing file): its message is already plain.
  | { state: 'refused'; message: string };
type EnvironmentState = { state: 'checking' } | { state: 'known'; environment: Environment } | { state: 'failed' };

/**
 * The app's root component. `adapters` is the one seam to the PC (fake in tests and in a plain browser). Create it once
 * (main.tsx): a new object on every render would re-run the environment check forever.
 *
 * @example
 * createRoot(root).render(<App adapters={adapters()} window={windowControls()} />);
 *
 * `sounds` is optional too: without it the app is silent (the unit tests).
 * `window` is optional: without it the app draws no title bar of its own (the unit tests).
 */
/** How often an open app looks for a newer version of itself (ADR-0020): every 6 hours. */
const UPDATE_CHECK_MS = 6 * 60 * 60 * 1000;

/** The menus in the left column, top to bottom, in the groups the owner sees. */
const MENU_GROUPS = [
  { id: 'start', sections: ['colour', 'photo', 'templates'] },
  { id: 'tune', sections: ['parts', 'icons', 'menus', 'buttons', 'gradient'] },
  { id: 'keep', sections: ['designs'] },
] as const;
export type Section = (typeof MENU_GROUPS)[number]['sections'][number];
const SECTION_GLYPH = {
  colour: 'colour',
  photo: 'photo',
  templates: 'templates',
  parts: 'parts',
  icons: 'icons',
  menus: 'menus',
  buttons: 'buttons',
  gradient: 'gradient',
  designs: 'designs',
} as const;

/**
 * Where the app starts: 'home' is the studio with every menu folded, 'settings' is the Settings page, and a menu's name is the studio
 * with that menu already open (the browser tests and the small UI tests use this).
 */
export type View = 'home' | 'settings' | Section;

export function App({
  adapters,
  window: win,
  sounds,
  photos,
  iconPainter,
  start = 'colour',
}: {
  adapters: Adapters;
  window?: WindowControls;
  sounds?: SoundPlayer;
  /** How pictures are read (a canvas in the real app). Without it the Photo screen stays closed. */
  photos?: PhotoReader;
  /** Draws the Spotify shortcut's icon (a canvas in the real app). Without it the shortcut section stays out. */
  iconPainter?: IconPainter;
  /** The page to open on. The real app opens on the studio with every menu folded (main.tsx); the small UI tests default to the One colour menu open. */
  start?: View;
}) {
  const [choice, setChoice] = useState<OneColourChoice>(START_CHOICE);
  const [hexText, setHexText] = useState(START_CHOICE.seed.slice(1));
  const [environment, setEnvironment] = useState<EnvironmentState>({ state: 'checking' });
  const [apply, setApply] = useState<Apply>({ state: 'idle' });
  const [lastApply, setLastApply] = useState<LastApply | null>(null);
  const [updateHidden, setUpdateHidden] = useState(false);
  const [guideHidden, setGuideHidden] = useState(false);
  const [recheck, setRecheck] = useState(0);
  const [view, setView] = useState<'home' | 'settings'>(start === 'settings' ? 'settings' : 'home');
  // The Morphfy JS Atelier button in Spotify (ADR-0025): asked when Settings opens.
  const [buttonAdded, setButtonAdded] = useState(false);
  const [buttonBusy, setButtonBusy] = useState(false);
  const [buttonProblem, setButtonProblem] = useState<AppErrorKind | undefined>();
  // Which menus of the left column are dropped open; several can be, and folding one never undoes what was set in it.
  const [openMenus, setOpenMenus] = useState<ReadonlySet<Section>>(
    () => new Set<Section>(start === 'home' || start === 'settings' ? [] : [start]),
  );
  // Compare view (original / kept / change) instead of the plain preview: on while the Part editor is open, or when asked.
  const [compare, setCompare] = useState(start === 'parts');
  const [saved, setSaved] = useState<SavedEntry[]>([]);
  const [savedFailed, setSavedFailed] = useState(false);
  const [last, setLast] = useState<Theme | undefined>(() => loadLastApplied(window.localStorage));
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings(window.localStorage));
  const [favourites, setFavourites] = useState<Favourites>(() => loadFavourites(window.localStorage));
  /** Changes the favourites and remembers them. */
  function changeFavourites(next: Favourites) {
    setFavourites(next);
    saveFavourites(window.localStorage, next);
  }
  // The welcome belongs to the app shell: it shows only when the window is given its own title bar (not in the small UI tests).
  const [greeting, setGreeting] = useState(true);
  const [parts, setParts] = useState<Theme['parts']>({});
  // The parts as last kept; `parts` is the change in progress (Keep change commits it, Undo drops it).
  const [kept, setKept] = useState<Theme['parts']>({});
  const [fonts, setFonts] = useState<FontRef[]>([]);
  const [icons, setIcons] = useState<Theme['icons']>({});
  // Glass menus (I-013): like the icons, applied as chosen (not part of the change in progress). Undefined is Normal.
  const [menus, setMenus] = useState<MenuLook | undefined>();
  const [hoverLabels, setHoverLabels] = useState<HoverLabelStyle | undefined>();
  // Glass buttons (I-016): applied as chosen, like the menus. Undefined is all solid.
  const [buttons, setButtons] = useState<ButtonLook | undefined>();
  // The background gradient (ADR-0024): applied as chosen, like the menus. Undefined is a plain background.
  const [gradient, setGradient] = useState<Gradient | undefined>();
  // The saved design in the preview (changes since it was picked can be saved back into it).
  const [editing, setEditing] = useState<string | undefined>();
  const [designProblem, setDesignProblem] = useState<{ id: string; text: string } | undefined>();
  // Picking a second design while a photo is still opening must not be overtaken by the first.
  const loadCount = useRef(0);
  const [fontFiles, setFontFiles] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<PartId>('song-titles');
  // The saved design the owner is only looking at (cursor on its small picture): drawn in the middle, nothing changes.
  const [peek, setPeek] = useState<Theme | undefined>();
  const peeked = openMenus.has('designs') ? peek : undefined;

  const [copy, setCopy] = useState<'idle' | 'copied' | 'failed'>('idle');

  // The design's timestamps are set when it is applied; the preview only needs the colours.
  // A template (or a saved design made from one) can be the base instead of the one-colour scheme; picking a colour clears it.
  const [baseOverride, setBaseOverride] = useState<Theme | undefined>();
  // A photo (with the owner's accent and wallpaper choices) is the base while the Photo screen is in use; picking a colour clears it.
  const [photo, setPhoto] = useState<LoadedPhoto | undefined>();
  const [photoSettings, setPhotoSettings] = useState<PhotoSettings>(DEFAULT_PHOTO_SETTINGS);
  const [photoProblem, setPhotoProblem] = useState<PhotoProblem | undefined>();
  const [photoBusy, setPhotoBusy] = useState(false);
  const swatches = useMemo(() => (photo ? extractPalette(photo.pixels, photo.width, photo.height) : []), [photo]);
  const photoBuilt = useMemo(
    () => (photo ? photoDesign(photo.key, swatches, choice.mode, photoSettings, new Date(0).toISOString()) : undefined),
    [photo, swatches, choice.mode, photoSettings],
  );
  const base = useMemo(
    () => photoBuilt?.theme ?? baseOverride ?? oneColourDesign(choice, new Date(0).toISOString()),
    [choice, baseOverride, photoBuilt],
  );
  const design = useMemo(
    () =>
      withGradient(
        withButtons(
          withHoverLabels(withMenus({ ...withParts(base, parts, fonts), icons }, menus), hoverLabels),
          buttons,
        ),
        gradient,
      ),
    [base, parts, fonts, icons, menus, hoverLabels, buttons, gradient],
  );
  // Notes about the selected part only (the engine's wording starts with the part's name).
  // The icons are not part of the "change in progress" (they are applied as chosen), so the kept design wears them too.
  const current = useMemo(
    () =>
      withGradient(
        withButtons(
          withHoverLabels(withMenus({ ...withParts(base, kept, fonts), icons }, menus), hoverLabels),
          buttons,
        ),
        gradient,
      ),
    [base, kept, fonts, icons, menus, hoverLabels, buttons, gradient],
  );
  const wallpaper = previewWallpaper(design, photo?.dataUri);
  const original = useMemo(() => oneColourDesign(START_CHOICE, new Date(0).toISOString()), []);
  const pending = JSON.stringify(parts) !== JSON.stringify(kept);
  const partNotes = useMemo(
    () => enforcePartReadability(parts, base.colours, base.mode).notes.filter((n) => n.startsWith(PARTS[selected])),
    [parts, base, selected],
  );

  // The window needs each non-Windows font's file to draw the preview in it (Spotify gets its own copy in user.css).
  useEffect(() => {
    let live = true;
    for (const font of [...fonts, ...(peek?.fonts ?? [])]) {
      if (font.source === 'windows' || font.file === undefined || fontFiles[font.id] !== undefined) continue;
      const { id, file } = font;
      void adapters.readAsset(file).then((result) => {
        if (live && result.ok) setFontFiles((files) => ({ ...files, [id]: result.value }));
      });
    }
    return () => {
      live = false;
    };
  }, [fonts, peek, fontFiles, adapters]);

  // The look-alike draws the chosen icons too (no Spotify restart to see them). Own pictures and saved designs' photos are
  // files: read each once. The saved designs' ones only when My designs is open (photos are big).
  const [assetFiles, setAssetFiles] = useState<Record<string, string>>({});
  const designsOpen = openMenus.has('designs');
  const wantedAssets = useMemo(() => {
    const pictured = designsOpen
      ? [...saved.flatMap((e) => ('theme' in e ? [e.theme] : [])), ...(last ? [last] : [])]
      : [];
    const iconAssets = [icons, ...pictured.map((t) => t.icons)]
      .flatMap((set) => Object.values(set))
      .map((ref) => ref.asset)
      .filter((asset) => parsePackAsset(asset) === undefined);
    const photoAssets = pictured.flatMap((t) => (t.wallpaper?.enabled ? [t.wallpaper.image] : []));
    return [...new Set([...iconAssets, ...photoAssets])];
  }, [icons, saved, last, designsOpen]);
  useEffect(() => {
    let live = true;
    for (const asset of wantedAssets) {
      if (assetFiles[asset] !== undefined) continue;
      void adapters.readAsset(asset).then((result) => {
        if (live && result.ok) setAssetFiles((files) => ({ ...files, [asset]: result.value }));
      });
    }
    return () => {
      live = false;
    };
  }, [wantedAssets, assetFiles, adapters]);

  /** A saved design's photo, once read. */
  const photoOf = (theme: Theme) => (theme.wallpaper ? assetFiles[theme.wallpaper.image] : undefined);
  const pictureOf = (theme: Theme) => <DesignPicture theme={theme} photoUri={photoOf(theme)} iconFiles={assetFiles} />;

  const shownIcons = useMemo(() => previewIcons(design.icons, assetFiles), [design.icons, assetFiles]);

  function pickFont(font: FontRef) {
    setFonts((current) => (current.some((f) => f.id === font.id) ? current : [...current, font]));
    editPart({ ...parts[selected], font: font.id });
  }

  /** Drops a menu open (or folds it). The compare view comes with the Part editor and leaves when it is folded. */
  function toggleMenu(id: Section) {
    const opening = !openMenus.has(id);
    setOpenMenus((current) => {
      const next = new Set(current);
      if (opening) next.add(id);
      else next.delete(id);
      return next;
    });
    if (id === 'parts') setCompare(opening);
  }
  /** Brings a menu into view (opens it, and leaves Settings if that was showing). */
  function showMenu(id: Section) {
    setView('home');
    setOpenMenus((current) => new Set(current).add(id));
    if (id === 'parts') setCompare(true);
  }
  /** Folds a menu away after its job is done (for example Templates after "Use"). */
  function foldMenu(id: Section) {
    setOpenMenus((current) => {
      const next = new Set(current);
      next.delete(id);
      return next;
    });
  }
  /** Picking a part in the preview opens the Part editor on it. */
  function pickPart(id: PartId) {
    setSelected(id);
    showMenu('parts');
  }

  function editPart(style: PartStyle | undefined) {
    setParts((current) => {
      const rest = Object.fromEntries(Object.entries(current).filter(([id]) => id !== selected));
      return style === undefined ? rest : { ...rest, [selected]: style };
    });
    setApply({ state: 'idle' });
  }

  useEffect(() => {
    let live = true;
    void adapters.detectEnvironment().then((result) => {
      if (live) setEnvironment(result.ok ? { state: 'known', environment: result.value } : { state: 'failed' });
    });
    return () => {
      live = false;
    };
  }, [adapters, recheck]);

  // Which design was applied on which Spotify version: read at the start and again after every finished apply.
  useEffect(() => {
    if (apply.state === 'applying') return;
    let live = true;
    void adapters.readLastApply().then((result) => {
      if (live && result.ok) setLastApply(result.value);
    });
    return () => {
      live = false;
    };
  }, [adapters, apply.state]);

  useEffect(() => {
    if (view !== 'settings') return;
    void adapters.spotifyButtonAdded().then((result) => {
      if (result.ok) setButtonAdded(result.value);
    });
  }, [adapters, view]);

  async function changeSpotifyButton(add: boolean) {
    setButtonBusy(true);
    setButtonProblem(undefined);
    const result = add ? await adapters.addSpotifyButton() : await adapters.removeSpotifyButton();
    setButtonBusy(false);
    if (result.ok) setButtonAdded(add);
    else setButtonProblem(result.error.kind);
  }

  // The app's own look: set on <html> so the page background follows too, and remembered for the next start.
  useEffect(() => {
    for (const [name, value] of Object.entries(settingsVariables(settings))) {
      document.documentElement.style.setProperty(name, value);
    }
    saveSettings(window.localStorage, settings);
  }, [settings]);

  // Zoom: the window zooms like a browser (webview zoom); without a window to ask, the page zooms itself. 100 % at the start asks
  // for nothing, because a fresh window already is at 100 %.
  const appliedZoom = useRef(1);
  useEffect(() => {
    if (settings.zoom === appliedZoom.current) return;
    appliedZoom.current = settings.zoom;
    if (win) void win.setZoom(settings.zoom);
    else if (settings.zoom === 1) document.documentElement.style.removeProperty('zoom');
    else document.documentElement.style.setProperty('zoom', String(settings.zoom));
  }, [settings.zoom, win]);
  function changeZoom(change: 'in' | 'out' | 'reset') {
    surprise();
    setSettings((s) => ({ ...s, zoom: change === 'reset' ? 1 : stepZoom(s.zoom, change === 'in' ? 1 : -1) }));
  }
  // Ctrl and + / − / 0, like a browser.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!event.ctrlKey || event.altKey) return;
      const change =
        event.key === '=' || event.key === '+'
          ? 'in'
          : event.key === '-'
            ? 'out'
            : event.key === '0'
              ? 'reset'
              : undefined;
      if (!change) return;
      event.preventDefault();
      setSettings((s) => ({
        ...s,
        zoom: change === 'reset' ? 1 : stepZoom(s.zoom, change === 'in' ? 1 : -1),
      }));
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  // Sounds: nothing may play before the owner's first click or key press, and one Settings switch mutes everything.
  useEffect(() => {
    if (!sounds) return;
    const unlock = () => {
      sounds.unlock();
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [sounds]);
  useEffect(() => {
    sounds?.setEnabled(settings.sounds);
  }, [sounds, settings.sounds]);
  /** A small chance of a silly sound after an ordinary action. */
  const surprise = () => {
    sounds?.surprise();
  };

  // The owner's saved designs (My designs, and the count on Home).
  async function refreshSaved() {
    const result = await adapters.listDesigns();
    setSavedFailed(!result.ok);
    if (result.ok) setSaved(readSaved(result.value));
  }
  useEffect(() => {
    let live = true;
    void adapters.listDesigns().then((result) => {
      if (!live) return;
      setSavedFailed(!result.ok);
      if (result.ok) setSaved(readSaved(result.value));
    });
    return () => {
      live = false;
    };
  }, [adapters]);

  // Morphfy JS Atelier's own updates (ADR-0020): looked for at start and every 6 hours; nothing is installed without the click.
  const [appUpdate, setAppUpdate] = useState<UpdateInfo | null>(null);
  const [appUpdateLater, setAppUpdateLater] = useState<string | null>(null);
  const [appUpdateState, setAppUpdateState] = useState<'idle' | 'installing' | { failed: AppError }>('idle');
  useEffect(() => {
    let live = true;
    const look = () => {
      void adapters.checkForUpdate().then((result) => {
        if (live && result.ok) setAppUpdate(result.value); // a failed look is silent: the next one tries again
      });
    };
    look();
    const timer = window.setInterval(look, UPDATE_CHECK_MS);
    return () => {
      live = false;
      window.clearInterval(timer);
    };
  }, [adapters]);
  async function installAppUpdate() {
    setAppUpdateState('installing');
    const result = await adapters.installUpdate();
    if (!result.ok) setAppUpdateState({ failed: result.error });
  }

  const [ownVersion, setOwnVersion] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void adapters.appVersion().then((result) => {
      if (live && result.ok) setOwnVersion(result.value);
    });
    return () => {
      live = false;
    };
  }, [adapters]);

  const lines = environment.state === 'known' ? statusLines(environment.environment) : null;
  const ready = lines !== null && lines.every((line) => line.ready);
  // An update wipes Spicetify's changes: a Spotify version other than the one the last apply was made on means they are gone.
  const spotifyUpdated =
    !updateHidden &&
    environment.state === 'known' &&
    lastApply?.spotifyVersion != null &&
    environment.environment.spotifyVersion !== null &&
    environment.environment.spotifyVersion !== lastApply.spotifyVersion;

  function pickColour(seed: string) {
    surprise();
    setBaseOverride(undefined);
    setPhoto(undefined);
    setGradient(withoutTemplateGradient);
    setChoice((c) => ({ ...c, seed }));
    setHexText(seed.slice(1));
    setApply({ state: 'idle' });
  }

  function typeHex(text: string) {
    setHexText(text);
    const hex = normaliseHex(text);
    if (hex) pickColour(hex);
  }

  /**
   * The design as it should be written down: a photo design first has its picture saved in the data folder, and then points at
   * that file (the name Rust made from the picture). `undefined` (with the error shown) when the picture could not be saved.
   */
  async function withSavedPicture(theme: Theme): Promise<Theme | undefined> {
    if (theme.source.kind !== 'photo' || !photo) return theme;
    const saved = await adapters.saveImage(photo.jpegBase64);
    if (!saved.ok) {
      setApply({ state: 'failed', error: saved.error });
      return undefined;
    }
    return withImage(theme, saved.value);
  }

  async function applyDesign(saved?: Theme) {
    const now = new Date().toISOString();
    setApply({ state: 'applying' });
    const shown = saved ? updatedDesign(design, saved, now) : { ...design, createdAt: now, updatedAt: now };
    const ready = await withSavedPicture(shown);
    if (ready) await applyTheme(ready);
  }

  /** Writes a design into Spotify through Spicetify (the current one, a saved one, or the last one again). */
  async function applyTheme(theme: Theme) {
    sounds?.play('quack');
    setApply({ state: 'applying' });
    try {
      const files: Record<string, string> = {};
      for (const font of usedFonts(theme)) {
        if (font.source === 'windows' || font.file === undefined) continue;
        const read = await adapters.readAsset(font.file);
        if (!read.ok) {
          setApply({ state: 'failed', error: read.error });
          return;
        }
        files[font.id] = read.value;
      }
      const iconFiles: Partial<Record<IconId, string>> = {};
      for (const id of ICON_IDS) {
        const ref = theme.icons[id];
        if (!ref) continue;
        const pack = parsePackAsset(ref.asset);
        if (pack) {
          iconFiles[id] = iconDataUri(pack.pack, pack.icon);
          continue;
        }
        const read = await adapters.readAsset(ref.asset);
        if (!read.ok) {
          setApply({ state: 'failed', error: read.error });
          return;
        }
        iconFiles[id] = read.value;
      }
      let wallpaper: string | undefined;
      if (theme.wallpaper?.enabled) {
        const read = await adapters.readAsset(theme.wallpaper.image);
        if (!read.ok) {
          setApply({ state: 'failed', error: read.error });
          return;
        }
        wallpaper = read.value;
      }
      const result = await adapters.applyTheme(
        theme.id,
        renderSpicetifyTheme(theme, {
          fonts: files,
          icons: iconFiles,
          ...(wallpaper === undefined ? {} : { wallpaper }),
        }),
      );
      setApply(result.ok ? { state: 'done' } : { state: 'failed', error: result.error });
      if (result.ok) {
        saveLastApplied(window.localStorage, theme);
        const used = theme.source.kind === 'colour' || theme.source.kind === 'template' ? theme.source.seed : undefined;
        if (used) changeFavourites(rememberColour(favourites, used));
        setLast(theme);
      }
    } catch (thrown) {
      if (thrown instanceof RangeError) {
        setApply({ state: 'refused', message: thrown.message });
        return;
      }
      // Adapters never throw and a one-colour design is far below the size limit, but the screen must never stay
      // stuck on "Applying…": anything unexpected becomes the plain "unknown" message.
      setApply({ state: 'failed', error: { kind: 'unknown', detail: String(thrown) } });
    }
  }

  /** The saved design with this id (damaged files have none). */
  const savedTheme = (id: string): Theme | undefined => {
    const entry = saved.find((e) => e.id === id);
    return entry !== undefined && 'theme' in entry ? entry.theme : undefined;
  };
  const reapplyTheme = lastApply === null ? undefined : (savedTheme(lastApply.id) ?? last);

  async function saveCurrent(name: string): Promise<{ ok: true; name: string } | { ok: false }> {
    const now = new Date().toISOString();
    const withPicture = await withSavedPicture(design);
    if (!withPicture) return { ok: false };
    const theme = savedDesign(withPicture, name, newDesignId(name, Math.random), now);
    const result = await adapters.saveDesign(theme.id, serialiseTheme(theme));
    if (!result.ok) return { ok: false };
    await refreshSaved();
    // What is in the preview is this design now.
    setEditing(theme.id);
    return { ok: true, name };
  }

  /** Writes what the preview shows into the saved design it came from (same name, same place in the list). */
  async function saveChanges(): Promise<boolean> {
    const existing = editing === undefined ? undefined : savedTheme(editing);
    if (!existing) return false;
    const withPicture = await withSavedPicture(design);
    if (!withPicture) return false;
    const theme = updatedDesign(withPicture, existing, new Date().toISOString());
    const result = await adapters.saveDesign(theme.id, serialiseTheme(theme));
    if (!result.ok) return false;
    await refreshSaved();
    return true;
  }

  async function renameSaved(id: string, name: string): Promise<boolean> {
    const theme = savedTheme(id);
    if (theme === undefined) return false;
    const next = renamed(theme, name, new Date().toISOString());
    const result = await adapters.saveDesign(id, serialiseTheme(next));
    if (result.ok) await refreshSaved();
    return result.ok;
  }

  async function deleteSaved(id: string): Promise<boolean> {
    const result = await adapters.deleteDesign(id);
    if (result.ok) await refreshSaved();
    return result.ok;
  }

  /** Loads a template into the editor, whole or just one layer of it (I-003 U-04), then shows it in the preview. */
  function useTemplate(template: Theme, layer: TemplateLayer) {
    const mixed = applyTemplateLayer(design, template, layer);
    if (layer === 'icons') return;
    if (layer === 'all') setEditing(undefined);
    if (layer !== 'fonts-and-shapes') {
      setPhoto(undefined);
      const name = layer === 'all' ? template.name : `${template.name} colours`;
      setBaseOverride({ ...mixed, name, id: layer === 'all' ? template.id : mixed.id });
      // The gradient is part of a template's colours: taking them takes it, or takes the old one away.
      setGradient(template.gradient);
    }
    if (layer !== 'colours') {
      setParts(mixed.parts);
      setKept(mixed.parts);
      setFonts(mixed.fonts);
    }
    surprise();
    setApply({ state: 'idle' });
  }

  /** Reads a picked or dropped picture and makes it the base of the design. */
  async function loadPhoto(file: File) {
    const problem = checkPhotoFile(file);
    setPhotoProblem(problem);
    if (problem || !photos) return;
    setPhotoBusy(true);
    const result = await photos.read(file);
    setPhotoBusy(false);
    if (!result.ok) {
      setPhotoProblem(result.problem);
      return;
    }
    surprise();
    setEditing(undefined);
    setBaseOverride(undefined);
    setPhoto(result.photo);
    setGradient(withoutTemplateGradient);
    setPhotoSettings((s) => ({ ...s, accentIndex: undefined }));
    setApply({ state: 'idle' });
  }

  /**
   * Puts a saved design into the preview and the menus, so every change from here on is made to it. False when it could not
   * be opened (a photo design whose picture is gone), or when another design was picked in the meantime.
   */
  async function loadSaved(id: string, then?: () => void): Promise<boolean> {
    const theme = savedTheme(id);
    if (!theme) return false;
    const mine = ++loadCount.current;
    setDesignProblem(undefined);
    let loaded: LoadedPhoto | undefined;
    if (theme.source.kind === 'photo') {
      const read = await adapters.readAsset(theme.source.image);
      const opened = read.ok && photos ? await photos.fromDataUri(read.value) : undefined;
      if (mine !== loadCount.current) return false;
      if (!opened?.ok) {
        setDesignProblem({ id, text: DESIGNS_TEXT.pictureFailed(theme.name) });
        return false;
      }
      loaded = opened.photo;
    }
    if (theme.source.kind === 'photo') {
      const w = theme.wallpaper;
      setBaseOverride(undefined);
      setPhotoSettings({
        accentIndex: theme.source.accentIndex,
        wallpaperOn: w?.enabled ?? false,
        look: w ? { blur: w.blur, dim: w.dim, filter: w.filter, grain: w.grain } : DEFAULT_PHOTO_SETTINGS.look,
      });
      setChoice((c) => ({ ...c, mode: theme.mode }));
    } else {
      const picked = choiceOf(theme);
      if (picked) {
        setBaseOverride(undefined);
        setChoice(picked);
        setHexText(picked.seed.slice(1));
      } else {
        setBaseOverride(theme);
        setChoice((c) => ({ ...c, mode: theme.mode }));
        if (theme.source.kind === 'template' && theme.source.seed) {
          setChoice({ seed: theme.source.seed, mode: theme.mode });
          setHexText(theme.source.seed.slice(1));
        }
      }
    }
    setPhoto(loaded);
    setParts(theme.parts);
    setKept(theme.parts);
    setFonts(theme.fonts);
    setIcons(theme.icons);
    setMenus(theme.menus);
    setHoverLabels(theme.hoverLabels);
    setButtons(theme.buttons);
    setGradient(theme.gradient);
    setEditing(id);
    setApply({ state: 'idle' });
    // Called here, not after an await, so a design with no picture opens in one step.
    then?.();
    return true;
  }

  /** Picks a saved design and opens the menu its main colour (or photo) is changed in. */
  async function editSaved(id: string) {
    const kind = savedTheme(id)?.source.kind;
    await loadSaved(id, () => {
      showMenu(kind === 'photo' ? 'photo' : 'colour');
      foldMenu('designs');
    });
  }

  /**
   * Apply on a saved design's card: the preview shows it and Spotify gets it. On the design already in the preview it applies
   * what the preview shows, so changes made since are not thrown away.
   */
  async function applySaved(id: string) {
    const theme = savedTheme(id);
    if (!theme) return;
    if (id === editing) await applyDesign(theme);
    else if (await loadSaved(id)) await applyTheme(theme);
  }

  async function copyCommand() {
    try {
      await navigator.clipboard.writeText(SPICETIFY_INSTALL_COMMAND);
      setCopy('copied');
    } catch {
      // Windows can refuse the clipboard; the command stays selectable with one click (user-select: all).
      setCopy('failed');
    }
  }

  const hexValid = normaliseHex(hexText) !== null;

  /** What the last Apply said, in plain words (shown beside the Apply button, and on Home beside "Apply again"). */
  const applyMessage =
    apply.state === 'applying'
      ? TEXT.applying
      : apply.state === 'done'
        ? TEXT.applied
        : apply.state === 'refused'
          ? apply.message
          : apply.state === 'failed'
            ? `${ERROR_MESSAGES[apply.error.kind].message} ${ERROR_MESSAGES[apply.error.kind].action}`
            : '';

  /** The short line beside a folded menu: what is set inside it. */
  function menuSummary(id: Section): string | undefined {
    switch (id) {
      case 'colour':
        return photo
          ? STUDIO_TEXT.summary.fromPhoto
          : baseOverride
            ? STUDIO_TEXT.summary.fromTemplate(baseOverride.name)
            : STUDIO_TEXT.summary.colour(choice.seed);
      case 'photo':
        return photos === undefined ? undefined : photo ? STUDIO_TEXT.summary.photo : STUDIO_TEXT.summary.noPhoto;
      case 'parts': {
        const n = Object.keys(design.parts).length;
        return n > 0 ? STUDIO_TEXT.summary.changed(n) : undefined;
      }
      case 'icons': {
        const n = Object.keys(design.icons).length;
        return n > 0 ? STUDIO_TEXT.summary.custom(n) : undefined;
      }
      case 'menus':
        return (
          [
            design.menus ? MENUS_TEXT.styles[design.menus.style] : undefined,
            design.hoverLabels ? MENUS_TEXT.labelSummary[design.hoverLabels] : undefined,
          ]
            .filter(Boolean)
            .join(', ') || undefined
        );
      case 'buttons':
        return design.buttons ? BUTTONS_TEXT.summary(design.buttons.glass, design.buttons.tinted) : undefined;
      case 'gradient':
        return design.gradient ? GRADIENT_TEXT.summary(design.gradient.colours.length) : undefined;
      case 'designs': {
        const n = saved.filter((e) => 'theme' in e).length;
        return n > 0 ? HOME_TEXT.savedCount(n) : undefined;
      }
      case 'templates':
        return baseOverride ? baseOverride.name : undefined;
    }
  }

  return (
    <div className={win ? 'desk desk-framed' : 'desk'}>
      {win && <TitleBar window={win} zoom={settings.zoom} onZoom={changeZoom} />}
      {win && greeting && settings.welcome && (
        <Welcome
          name={settings.callMe}
          onDone={() => {
            setGreeting(false);
          }}
        />
      )}
      {environment.state === 'known' && !ready && !guideHidden && (
        <EnvironmentGuide
          environment={environment.environment}
          copied={copy === 'copied'}
          copyFailed={copy === 'failed'}
          onCopy={() => void copyCommand()}
          onCheckAgain={() => {
            setEnvironment({ state: 'checking' });
            setRecheck((n) => n + 1);
          }}
          onContinue={() => {
            setGuideHidden(true);
          }}
        />
      )}
      <style>{previewFontFaces([...fonts, ...(peeked?.fonts ?? [])], fontFiles)}</style>
      {appUpdate !== null && appUpdate.version !== appUpdateLater && (
        <div className="update-banner" role="status">
          <div>
            <strong>{APP_UPDATE_TEXT.title}</strong> {appUpdateState === 'installing' && APP_UPDATE_TEXT.installing}
            {typeof appUpdateState === 'object' &&
              `${ERROR_MESSAGES[appUpdateState.failed.kind].message} ${ERROR_MESSAGES[appUpdateState.failed.kind].action}`}
          </div>
          {appUpdateState !== 'installing' && (
            <>
              <button
                type="button"
                className="small"
                onClick={() => {
                  void installAppUpdate();
                }}
              >
                {APP_UPDATE_TEXT.now}
              </button>
              <button
                type="button"
                className="small"
                onClick={() => {
                  setAppUpdateLater(appUpdate.version);
                }}
              >
                {APP_UPDATE_TEXT.later}
              </button>
            </>
          )}
        </div>
      )}
      {spotifyUpdated && (
        <div className="update-banner" role="status">
          <div>
            <strong>{UPDATED_TEXT.title}</strong> {UPDATED_TEXT.why}
            {reapplyTheme === undefined && <> {UPDATED_TEXT.noDesign}</>}
          </div>
          {reapplyTheme !== undefined && (
            <button
              type="button"
              className="small"
              disabled={!ready || apply.state === 'applying'}
              onClick={() => void applyTheme(reapplyTheme)}
            >
              {UPDATED_TEXT.reapply}
            </button>
          )}
          <button
            type="button"
            className="small"
            onClick={() => {
              setUpdateHidden(true);
            }}
          >
            {UPDATED_TEXT.dismiss}
          </button>
        </div>
      )}
      <header className="strip strip-top">
        <button
          type="button"
          className={view === 'home' ? 'bar-icon bar-icon-active' : 'bar-icon'}
          aria-label={HOME_TEXT.nav}
          aria-current={view === 'home' ? 'page' : undefined}
          onClick={() => {
            setView('home');
          }}
        >
          <Glyph name="home" size={22} />
        </button>
        <h1 className="logo">{APP_TITLE}</h1>
        <button
          type="button"
          className={view === 'settings' ? 'bar-icon bar-icon-active bar-icon-end' : 'bar-icon bar-icon-end'}
          aria-label={SETTINGS_TEXT.open}
          aria-pressed={view === 'settings'}
          onClick={() => {
            setView(view === 'settings' ? 'home' : 'settings');
          }}
        >
          <Glyph name="settings" size={22} />
        </button>
      </header>

      {/* The studio stays mounted while Settings is open, so nothing the owner set is lost by looking at Settings. */}
      <main className="bench" hidden={view === 'settings'}>
        <PanelResizer
          width={settings.panelWidth}
          onChange={(panelWidth) => {
            setSettings((s) => ({ ...s, panelWidth }));
          }}
        />
        <nav className="dock" aria-label={STUDIO_TEXT.menusLabel}>
          {MENU_GROUPS.map((group) => (
            <div key={group.id} className="dock-group" role="group" aria-labelledby={`dock-group-${group.id}`}>
              <h2 id={`dock-group-${group.id}`} className="dock-group-title">
                {STUDIO_TEXT.groups[group.id]}
              </h2>
              {group.sections.map((id) => (
                <DockSection
                  key={id}
                  id={id}
                  title={STUDIO_TEXT.sections[id].title}
                  glyph={SECTION_GLYPH[id]}
                  open={openMenus.has(id)}
                  disabled={id === 'photo' && photos === undefined}
                  {...(id === 'photo' && photos === undefined ? { note: STUDIO_TEXT.soon } : {})}
                  summary={menuSummary(id)}
                  onToggle={() => {
                    toggleMenu(id);
                  }}
                >
                  {id === 'colour' && (
                    <section className="panel" aria-labelledby="colour-title">
                      <h2 id="colour-title" className="panel-title">
                        {TEXT.colourPanel}
                      </h2>
                      {baseOverride && <p className="field-label">{TEMPLATES_TEXT.basedOn(baseOverride.name)}</p>}
                      {photo && <p className="field-label">{PHOTO_TEXT.basedOn}</p>}
                      <label className="swatch">
                        <input
                          type="color"
                          value={choice.seed}
                          onChange={(e) => {
                            pickColour(e.target.value);
                          }}
                          aria-label={TEXT.colourPanel}
                        />
                      </label>
                      <label className="field">
                        <span className="field-label">{TEXT.hexLabel}</span>
                        <span className="well hex">
                          <span aria-hidden="true">#</span>
                          <input
                            value={hexText}
                            onChange={(e) => {
                              typeHex(e.target.value);
                            }}
                            maxLength={7}
                            spellCheck={false}
                            aria-invalid={!hexValid}
                            aria-describedby={hexValid ? undefined : 'hex-error'}
                          />
                        </span>
                      </label>
                      {!hexValid && (
                        <p id="hex-error" className="field-error">
                          {TEXT.hexInvalid}
                        </p>
                      )}
                      <ColourPicks
                        favourites={favourites}
                        current={choice.seed}
                        onUse={pickColour}
                        onToggle={(hex) => {
                          changeFavourites(toggleColour(favourites, hex));
                        }}
                      />
                      <fieldset className="field">
                        <legend className="field-label">{TEXT.modeLabel}</legend>
                        <div className="well segmented">
                          {(['dark', 'light'] as const).map((mode) => (
                            <label key={mode} className={choice.mode === mode ? 'segment segment-on' : 'segment'}>
                              <input
                                type="radio"
                                name="mode"
                                checked={choice.mode === mode}
                                onChange={() => {
                                  surprise();
                                  setBaseOverride(undefined);
                                  setChoice((c) => ({ ...c, mode }));
                                  setApply({ state: 'idle' });
                                }}
                              />
                              {mode === 'dark' ? TEXT.dark : TEXT.light}
                            </label>
                          ))}
                        </div>
                      </fieldset>
                    </section>
                  )}
                  {id === 'photo' && (
                    <PhotoScreen
                      photo={photo}
                      swatches={swatches}
                      accentIndex={photoBuilt?.theme.source.kind === 'photo' ? photoBuilt.theme.source.accentIndex : 0}
                      mode={choice.mode}
                      settings={photoSettings}
                      dim={photoBuilt?.dim ?? photoSettings.look.dim}
                      notes={photoBuilt?.notes ?? []}
                      problem={photoProblem}
                      busy={photoBusy}
                      onFile={(file) => {
                        void loadPhoto(file);
                      }}
                      onAccent={(index) => {
                        surprise();
                        setPhotoSettings((s) => ({ ...s, accentIndex: index }));
                        setApply({ state: 'idle' });
                      }}
                      onMode={(mode) => {
                        surprise();
                        setChoice((c) => ({ ...c, mode }));
                        setApply({ state: 'idle' });
                      }}
                      onWallpaperOn={(on) => {
                        setPhotoSettings((s) => ({ ...s, wallpaperOn: on }));
                        setApply({ state: 'idle' });
                      }}
                      onLook={(patch) => {
                        setPhotoSettings((s) => ({ ...s, look: { ...s.look, ...patch } }));
                        setApply({ state: 'idle' });
                      }}
                    />
                  )}
                  {id === 'templates' && <Templates templates={TEMPLATES} onUse={useTemplate} />}
                  {id === 'parts' && (
                    <Inspector
                      favouriteFonts={favourites.fonts}
                      onToggleFavouriteFont={(family) => {
                        changeFavourites(toggleFont(favourites, family));
                      }}
                      extra={
                        <PartMix
                          part={selected}
                          design={design}
                          onAccept={(next) => {
                            setParts(next.parts);
                            setFonts(next.fonts);
                            setApply({ state: 'idle' });
                          }}
                        />
                      }
                      selected={selected}
                      style={parts[selected]}
                      notes={partNotes}
                      onSelect={setSelected}
                      onChange={editPart}
                      adapters={adapters}
                      fonts={fonts}
                      onPickFont={pickFont}
                    />
                  )}
                  {id === 'icons' && (
                    <Icons
                      adapters={adapters}
                      icons={icons}
                      onChange={setIcons}
                      colours={{ glyph: design.colours.button, background: design.colours.sidebar }}
                      {...(iconPainter ? { painter: iconPainter } : {})}
                    />
                  )}
                  {id === 'menus' && (
                    <Menus
                      look={menus}
                      colours={design.colours}
                      onChange={setMenus}
                      labels={hoverLabels}
                      onLabelsChange={setHoverLabels}
                    />
                  )}
                  {id === 'buttons' && <Buttons look={buttons} colours={design.colours} onChange={setButtons} />}
                  {id === 'gradient' && (
                    <GradientControls
                      value={gradient}
                      colours={design.colours}
                      photoShowing={design.wallpaper?.enabled ?? false}
                      onChange={setGradient}
                    />
                  )}
                  {id === 'designs' && (
                    <>
                      <LastApplied
                        picture={pictureOf}
                        onPeek={setPeek}
                        last={last}
                        canApply={ready && apply.state !== 'applying'}
                        onApplyLast={() => {
                          if (last) void applyTheme(last);
                        }}
                      />
                      <MyDesigns
                        picture={pictureOf}
                        onPeek={setPeek}
                        entries={saved}
                        loadFailed={savedFailed}
                        canApply={ready && apply.state !== 'applying'}
                        onSave={saveCurrent}
                        editing={editing}
                        problem={designProblem}
                        onShow={(designId) => {
                          void loadSaved(designId);
                        }}
                        onSaveChanges={saveChanges}
                        onApply={(designId) => {
                          void applySaved(designId);
                        }}
                        onEdit={(designId) => {
                          void editSaved(designId);
                        }}
                        onRename={renameSaved}
                        onDelete={deleteSaved}
                        onRestore={async () => {
                          const result = await adapters.restoreSpotify();
                          return result.ok ? null : result.error;
                        }}
                      />
                    </>
                  )}
                </DockSection>
              ))}
            </div>
          ))}
        </nav>

        <section className="stage" aria-labelledby="stage-title">
          <header className="stage-head">
            <div className="stage-heading">
              <h2 id="stage-title" className="stage-title">
                {STUDIO_TEXT.previewHeading}
              </h2>
              <p className="stage-hint">{peeked ? DESIGNS_TEXT.peeking(peeked.name) : STUDIO_TEXT.previewHint}</p>
            </div>
            <div className="stage-tools">
              {(pending || openMenus.has('parts')) && (
                <div className="compare-actions">
                  <button
                    type="button"
                    className="small"
                    disabled={!pending}
                    onClick={() => {
                      surprise();
                      setKept(parts);
                    }}
                  >
                    {COMPARE_TEXT.keep}
                  </button>
                  <button
                    type="button"
                    className="small"
                    disabled={!pending}
                    onClick={() => {
                      setParts(kept);
                      setApply({ state: 'idle' });
                    }}
                  >
                    {COMPARE_TEXT.undo}
                  </button>
                  {pending && <span className="field-label">{COMPARE_TEXT.pending}</span>}
                </div>
              )}
              <button
                type="button"
                className={compare ? 'small tool-on' : 'small'}
                aria-pressed={compare}
                onClick={() => {
                  setCompare((c) => !c);
                }}
              >
                <Glyph name="compare" size={16} /> {STUDIO_TEXT.compare}
              </button>
              <div className="apply-area">
                <p className="apply-result" role="status">
                  {applyMessage}
                </p>
                <button
                  type="button"
                  className="apply"
                  disabled={!ready || apply.state === 'applying'}
                  onClick={() => void applyDesign()}
                >
                  {TEXT.apply}
                </button>
              </div>
            </div>
          </header>
          <div className={peeked ? 'stage-body stage-peeking' : 'stage-body'}>
            {compare ? (
              <Compare
                original={original}
                current={current}
                change={design}
                iconFiles={assetFiles}
                {...(photo ? { photoUri: photo.dataUri } : {})}
                selected={selected}
                onSelect={pickPart}
              />
            ) : (
              <SpotifyPreview
                colours={design.colours}
                parts={design.parts}
                fonts={design.fonts}
                icons={shownIcons}
                {...(design.menus ? { menus: design.menus } : {})}
                {...(design.hoverLabels ? { hoverLabels: design.hoverLabels } : {})}
                {...(design.buttons ? { buttons: design.buttons } : {})}
                {...(design.gradient ? { gradient: design.gradient } : {})}
                {...(wallpaper ? { wallpaper } : {})}
              />
            )}
            {/* Last, and alone on screen while looking: what is above stays as it was, only out of sight. */}
            {peeked && <SpotifyPreview {...previewProps(peeked, photoOf(peeked), assetFiles)} testId="preview-peek" />}
          </div>
        </section>
      </main>

      {view === 'settings' && (
        <main className="bench bench-settings">
          <Settings
            spotifyButton={{
              added: buttonAdded,
              busy: buttonBusy,
              problem: buttonProblem,
              ready,
              onChange: (add) => void changeSpotifyButton(add),
            }}
            settings={settings}
            onChange={(next) => {
              surprise();
              setSettings(next);
            }}
          />
        </main>
      )}

      <footer className="strip strip-bottom">
        <div className="status" aria-live="polite">
          {lines === null ? (
            <span className="status-line">{environment.state === 'checking' ? TEXT.checking : TEXT.checkFailed}</span>
          ) : (
            lines.map((line) => (
              <span key={line.label} className={line.ready ? 'status-line' : 'status-line status-line-off'}>
                {line.label}
              </span>
            ))
          )}
          {ownVersion !== null && <span className="status-line">{appVersionLine(ownVersion)}</span>}
          {lines
            ?.filter((line) => !line.ready)
            .map((line) => (
              <span key={`${line.label}-help`} className="status-help">
                {line.help}
                {line.showInstallCommand === true && (
                  <span className="command">
                    <code>{SPICETIFY_INSTALL_COMMAND}</code>
                    <button type="button" className="small" onClick={() => void copyCommand()}>
                      {copy === 'copied' ? TEXT.copied : TEXT.copy}
                    </button>
                    {copy === 'failed' && <span className="field-error">{TEXT.copyFailed}</span>}
                  </span>
                )}
              </span>
            ))}
        </div>
      </footer>
    </div>
  );
}
