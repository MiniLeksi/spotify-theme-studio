// @vitest-environment jsdom
// The Icons screen (I-007 U-02): pick a pack, switch single icons, apply, save, and come back to it.
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createFakeAdapters, type FakeAdapters } from '../adapters/fake';
import { ICON_CATALOGUE, ICON_IDS, ICONS } from '../engine/icons';
import { App } from './App';
import { ICON_GROUPS } from './iconGroups';
import { openScreen } from './navigate.testkit';
import type { IconPainter } from './iconPainter';
import { DESIGNS_TEXT as D, ERROR_MESSAGES, ICONS_TEXT as I, TEXT } from './messages';

beforeEach(() => {
  window.localStorage.clear();
});
afterEach(cleanup);

async function open(fake: FakeAdapters = createFakeAdapters()) {
  render(<App adapters={fake} start="icons" />);
  await screen.findByText('Spicetify 2.46.7');
  return fake;
}
const screenUi = () => within(screen.getByRole('region', { name: I.title }));
const header = (title: string) => screenUi().getByRole('button', { name: new RegExp(`^${title}`) });
/** The icons come in groups that open and close: opens the one called `title`, unless it already is. */
const openGroup = (title: string) => {
  if (header(title).getAttribute('aria-expanded') !== 'true') fireEvent.click(header(title));
};
const openGroupOf = (name: string) => {
  const group = ICON_GROUPS.find((g) => g.ids.some((id) => ICONS[id] === name));
  openGroup(group?.title ?? name);
};
/** Opens the choices under one icon's row, unless they are already open. */
const openChoices = (name: string) => {
  const rowButton = screenUi().getByRole('button', { name: I.choosePicture(name) });
  if (rowButton.getAttribute('aria-expanded') !== 'true') fireEvent.click(rowButton);
};
const openAllGroups = () => {
  for (const group of ICON_GROUPS) openGroup(group.title);
};
const pack = (name: string) => screenUi().getByRole('radio', { name });
const appliedCss = (fake: FakeAdapters) => {
  const call = fake.calls.findLast((c) => c.method === 'applyTheme');
  return call?.method === 'applyTheme' ? call.files.userCss : '';
};
async function applyNow(fake: FakeAdapters) {
  const before = fake.calls.filter((c) => c.method === 'applyTheme').length;
  fireEvent.click(screen.getByRole('button', { name: TEXT.apply }));
  await waitFor(() => {
    expect(fake.calls.filter((c) => c.method === 'applyTheme').length).toBe(before + 1);
  });
}

describe('Icons screen', () => {
  it('offers Original Spotify and three packs, starting on the original', async () => {
    await open();
    expect(pack(I.original).getAttribute('aria-checked')).toBe('true');
    for (const name of ['Rounded', 'Bold', 'Solid']) expect(pack(name).getAttribute('aria-checked')).toBe('false');
  });

  it('every icon is in exactly one group', () => {
    expect(ICON_GROUPS.flatMap((g) => g.ids).sort()).toEqual([...ICON_IDS].sort());
  });

  it('shows the icons in groups, with only the player buttons open at first', async () => {
    await open();
    for (const group of ICON_GROUPS) {
      expect(header(group.title).getAttribute('aria-expanded')).toBe(String(group.id === 'player'));
    }
    expect(screenUi().getByText(ICONS.play)).toBeTruthy();
    expect(screenUi().queryByText(ICONS.heart)).toBeNull();
    fireEvent.click(header('Player buttons'));
    expect(screenUi().queryByText(ICONS.play)).toBeNull();
  });

  it('a row opens its choices right under it, and closes them again', async () => {
    await open();
    const row = () => screenUi().getByRole('button', { name: I.choosePicture(ICONS.next) });
    fireEvent.click(row());
    const item = row().closest('li');
    expect(item && within(item).getByRole('group', { name: I.picturePanel(ICONS.next) })).toBeTruthy();
    fireEvent.click(row());
    expect(screenUi().queryByRole('group', { name: I.picturePanel(ICONS.next) })).toBeNull();
  });

  it('a group says how many of its icons are changed', async () => {
    await open();
    expect(header('Player buttons').textContent).not.toContain(I.changed(1));
    fireEvent.click(screenUi().getByRole('checkbox', { name: I.switchOn(ICONS.play) }));
    expect(header('Player buttons').textContent).toContain(I.changed(1));
  });

  it('lists every icon by its plain name, and says which one this Spotify cannot show', async () => {
    await open();
    openAllGroups();
    // (The logo's box, open with its group, has a "Search" button: look at the rows' names only.)
    for (const id of ICON_IDS) expect(screenUi().getByText(ICONS[id], { selector: '.icon-name' })).toBeTruthy();
    const unavailable = ICON_IDS.filter((id) => ICON_CATALOGUE[id].selectors.length === 0);
    expect(unavailable).toEqual(['library', 'now-playing-view']);
    expect(screenUi().getAllByText(I.unavailable)).toHaveLength(2);
  });

  it('picking a pack and pressing Apply draws every available icon from it, in the stencil style', async () => {
    const fake = await open();
    fireEvent.click(pack('Bold'));
    expect(pack('Bold').getAttribute('aria-checked')).toBe('true');
    await applyNow(fake);
    const css = appliedCss(fake);
    expect(css).toContain('10. Icons');
    expect(css).toMatch(/mask: url\("data:image\/svg\+xml;base64,/);
    expect(css).toContain('/* Play */');
    expect(css).toContain('/* Volume */');
  });

  it('the Spotify look-alike shows the chosen pack at once, without applying, and Original takes it away', async () => {
    await open();
    const custom = () => screen.getByTestId('preview').querySelectorAll('[data-custom]').length;
    expect(custom()).toBe(0);
    fireEvent.click(pack('Bold'));
    expect(custom()).toBeGreaterThan(10);
    fireEvent.click(pack(I.original));
    expect(custom()).toBe(0);
  });

  it('Original Spotify takes every icon back out', async () => {
    const fake = await open();
    fireEvent.click(pack('Solid'));
    fireEvent.click(pack(I.original));
    await applyNow(fake);
    expect(appliedCss(fake)).not.toContain('10. Icons');
  });

  it('a single icon can be switched back to the original while the rest keep the pack', async () => {
    const fake = await open();
    fireEvent.click(pack('Rounded'));
    fireEvent.click(screenUi().getByRole('checkbox', { name: I.switchOn(ICONS.play) }));
    await applyNow(fake);
    const css = appliedCss(fake);
    expect(css).not.toContain('/* Play */');
    expect(css).toContain('/* Pause */');
  });

  it('a mix of packs shows as "Your own mix" with no pack selected', async () => {
    await open();
    fireEvent.click(pack('Rounded'));
    fireEvent.click(screenUi().getByRole('checkbox', { name: I.switchOn(ICONS.play) }));
    expect(screenUi().getByText(I.mixed)).toBeTruthy();
    for (const name of [I.original, 'Rounded', 'Bold', 'Solid']) {
      expect(pack(name).getAttribute('aria-checked')).toBe('false');
    }
  });

  it('saved designs keep their icons, and editing one brings them back', async () => {
    const fake = await open();
    fireEvent.click(pack('Solid'));
    openScreen(D.nav);
    fireEvent.change(screen.getByRole('textbox', { name: D.nameLabel }), { target: { value: 'Chunky' } });
    fireEvent.click(screen.getByRole('button', { name: D.save }));
    await screen.findByText(D.saved('Chunky'));
    const saved = fake.calls.findLast((c) => c.method === 'saveDesign');
    expect(saved?.method === 'saveDesign' && saved.json).toContain('pack:solid/play');

    openScreen(/^Icons$/);
    fireEvent.click(pack(I.original));
    openScreen(D.nav);
    fireEvent.click(within(screen.getByRole('listitem', { name: 'Chunky' })).getByRole('button', { name: D.edit }));
    openScreen(/^Icons$/);
    expect(pack('Solid').getAttribute('aria-checked')).toBe('true');
  });
});

describe('own pictures and online icons', () => {
  const file = (name: string, content: BlobPart, type: string) => new File([content], name, { type });
  const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M3 3h18v18H3z"/></svg>';
  const choose = (name: string) => {
    openGroupOf(name);
    openChoices(name);
  };
  const upload = (f: File) => {
    fireEvent.change(screenUi().getByLabelText(I.upload), { target: { files: [f] } });
  };
  const saves = (fake: FakeAdapters) => fake.calls.filter((c) => c.method === 'saveIconFile');

  it('an uploaded SVG is cleaned, saved, shown, and drawn in the stencil style for just that icon', async () => {
    const fake = await open();
    choose(ICONS.play);
    upload(file('mine.svg', SVG, 'image/svg+xml'));
    await waitFor(() => {
      expect(saves(fake)).toHaveLength(1);
    });
    await applyNow(fake);
    const css = appliedCss(fake);
    expect(css).toContain('/* Play */');
    expect(css).not.toContain('/* Pause */');
    expect(css).toMatch(/mask: url\("data:image\/svg\+xml;base64,/);
  });

  it('an uploaded picture shows up in the look-alike as soon as it is saved', async () => {
    const fake = await open();
    choose(ICONS.play);
    upload(file('mine.svg', SVG, 'image/svg+xml'));
    await waitFor(() => {
      expect(saves(fake)).toHaveLength(1);
    });
    await waitFor(() => {
      const plays = [...screen.getByTestId('preview').querySelectorAll('[data-icon="play"]')];
      expect(plays.length).toBeGreaterThan(0);
      expect(plays.every((el) => el.getAttribute('data-custom') === 'mask')).toBe(true);
    });
    expect(screen.getByTestId('preview').querySelectorAll('[data-icon="pause"][data-custom]')).toHaveLength(0);
  });

  it('regression: after picking a file the box names it, instead of “No file chosen”', async () => {
    await open();
    choose(ICONS.play);
    expect(screenUi().queryByText(I.chosenFile('mine.svg'))).toBeNull();
    upload(file('mine.svg', SVG, 'image/svg+xml'));
    expect(await screen.findByText(I.chosenFile('mine.svg'))).toBeTruthy();
    // Another icon starts clean: the name belongs to the icon it was picked for.
    choose(ICONS.pause);
    expect(screenUi().queryByText(I.chosenFile('mine.svg'))).toBeNull();
  });

  it('an SVG with a script is refused in plain words and nothing is saved', async () => {
    const fake = await open();
    choose(ICONS.play);
    upload(file('evil.svg', '<svg viewBox="0 0 1 1"><script>alert(1)</script></svg>', 'image/svg+xml'));
    expect(await screen.findByText(new RegExp(I.svgRefused))).toBeTruthy();
    expect(saves(fake)).toHaveLength(0);
  });

  it('a file that is not SVG, PNG or WebP, or is over 1 MB, is refused before anything is saved', async () => {
    const fake = await open();
    choose(ICONS.play);
    upload(file('a.exe', 'MZ', 'application/octet-stream'));
    expect(await screen.findByText(I.badKind)).toBeTruthy();
    upload(file('big.png', new Uint8Array(1_100_000), 'image/png'));
    expect(await screen.findByText(I.tooBig)).toBeTruthy();
    expect(saves(fake)).toHaveLength(0);
  });

  it('a PNG becomes a full-colour picture when "colour it like my theme" is off', async () => {
    const fake = await open();
    choose(ICONS.heart);
    fireEvent.click(screenUi().getByRole('checkbox', { name: I.stencil }));
    upload(file('h.png', new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2]), 'image/png'));
    await waitFor(() => {
      expect(saves(fake)).toHaveLength(1);
    });
    await applyNow(fake);
    expect(appliedCss(fake)).toMatch(/background: url\("data:image\/png;base64,/);
  });

  it('a failed save is shown only through the plain error messages', async () => {
    const fake = await open();
    fake.fail('saveIconFile', { kind: 'file-io', detail: 'SECRET-PATH' });
    choose(ICONS.play);
    upload(file('mine.svg', SVG, 'image/svg+xml'));
    await screen.findByText(new RegExp(ERROR_MESSAGES['file-io'].message));
    expect(document.body.textContent).not.toContain('SECRET-PATH');
  });

  it('searching online lists open-licence icons, and one click saves the cleaned SVG as that icon', async () => {
    const fake = await open();
    choose(ICONS.heart);
    fireEvent.change(screenUi().getByRole('textbox', { name: I.searchLabel }), { target: { value: 'heart' } });
    fireEvent.click(screenUi().getByRole('button', { name: I.search }));
    const hit = await screenUi().findByRole('button', { name: I.chooseHit('mdi:heart') });
    expect(screenUi().getAllByText(/Apache-2\.0/).length).toBeGreaterThan(0);
    fireEvent.click(hit);
    await waitFor(() => {
      expect(saves(fake)).toHaveLength(1);
    });
    await applyNow(fake);
    expect(appliedCss(fake)).toContain('/* Save (heart / plus) */');
  });

  it('searching while offline says so plainly', async () => {
    const fake = await open();
    fake.fail('searchIcons', { kind: 'offline', detail: 'SECRET-NET' });
    choose(ICONS.heart);
    fireEvent.change(screenUi().getByRole('textbox', { name: I.searchLabel }), { target: { value: 'heart' } });
    fireEvent.click(screenUi().getByRole('button', { name: I.search }));
    await screen.findByText(new RegExp(ERROR_MESSAGES.offline.message));
    expect(document.body.textContent).not.toContain('SECRET-NET');
  });

  it('a design with an uploaded icon keeps it: saved, then applied again from the saved design', async () => {
    const fake = await open();
    choose(ICONS.play);
    upload(file('mine.svg', SVG, 'image/svg+xml'));
    await waitFor(() => {
      expect(saves(fake)).toHaveLength(1);
    });
    openScreen(D.nav);
    fireEvent.change(screen.getByRole('textbox', { name: D.nameLabel }), { target: { value: 'Mine' } });
    fireEvent.click(screen.getByRole('button', { name: D.save }));
    await screen.findByText(D.saved('Mine'));
    fireEvent.click(within(screen.getByRole('listitem', { name: 'Mine' })).getByRole('button', { name: D.apply }));
    await waitFor(() => {
      expect(appliedCss(fake)).toContain('/* Play */');
    });
    expect(fake.calls.some((c) => c.method === 'readAsset' && c.path.startsWith('assets/icons/'))).toBe(true);
  });
});

describe('Spotify shortcut icon', () => {
  const painter: IconPainter = {
    shrink: () => Promise.resolve(undefined),
    toPng: (svg, glyph, background) => Promise.resolve(btoa(`${glyph}|${background ?? 'none'}|${String(svg.length)}`)),
  };
  async function openWithPainter() {
    const fake = createFakeAdapters();
    render(<App adapters={fake} start="icons" iconPainter={painter} />);
    await screen.findByText('Spicetify 2.46.7');
    openGroup('Desktop shortcut');
    return fake;
  }
  const calls = (fake: FakeAdapters, method: string) => fake.calls.filter((c) => c.method === method);

  it('is only offered when the window can draw a picture', async () => {
    await open();
    openGroup('Desktop shortcut');
    expect(screen.queryByRole('button', { name: I.shortcutMake })).toBeNull();
  });

  it('regression: the logo picture and the shortcut are one box, not two', async () => {
    await openWithPainter();
    const boxes = () => document.querySelectorAll('.icon-editor');
    expect(boxes()).toHaveLength(1);
    const box = within(screen.getByRole('group', { name: I.shortcutHeading }));
    expect(box.getByLabelText(I.upload)).toBeTruthy();
    expect(box.getByRole('button', { name: I.shortcutMake })).toBeTruthy();
    // With the picture choices folded away there is still one box, with the shortcut's buttons.
    fireEvent.click(screenUi().getByRole('button', { name: I.choosePicture(ICONS.logo) }));
    expect(boxes()).toHaveLength(1);
    expect(screen.getByRole('button', { name: I.shortcutMake })).toBeTruthy();
    expect(screenUi().queryByLabelText(I.upload)).toBeNull();
  });

  it('makes the shortcut from the logo icon, says what it did, and warns about the running window', async () => {
    const fake = await openWithPainter();
    expect(screen.getByText(I.shortcutWindowNote)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: I.shortcutMake }));
    expect(await screen.findByText(I.shortcutDone)).toBeTruthy();
    expect(calls(fake, 'setShortcutIcon')).toHaveLength(1);
    // Now it can be taken away again.
    fireEvent.click(await screen.findByRole('button', { name: I.shortcutReset }));
    expect(await screen.findByText(I.shortcutGone)).toBeTruthy();
    expect(calls(fake, 'resetShortcutIcon')).toHaveLength(1);
    expect(screen.queryByRole('button', { name: I.shortcutReset })).toBeNull();
  });

  it('a failure is explained plainly, never with the technical detail', async () => {
    const fake = await openWithPainter();
    fake.fail('setShortcutIcon', { kind: 'file-io', detail: 'SECRET-LNK' });
    fireEvent.click(screen.getByRole('button', { name: I.shortcutMake }));
    await screen.findByText(new RegExp(ERROR_MESSAGES['file-io'].message));
    expect(document.body.textContent).not.toContain('SECRET-LNK');
  });

  it('a picture that cannot be drawn says so and asks the PC for nothing', async () => {
    const fake = createFakeAdapters();
    render(
      <App
        adapters={fake}
        start="icons"
        iconPainter={{ shrink: () => Promise.resolve(undefined), toPng: () => Promise.resolve(undefined) }}
      />,
    );
    await screen.findByText('Spicetify 2.46.7');
    openGroup('Desktop shortcut');
    fireEvent.click(screen.getByRole('button', { name: I.shortcutMake }));
    expect(await screen.findByText(I.shortcutNoPicture)).toBeTruthy();
    expect(calls(fake, 'setShortcutIcon')).toHaveLength(0);
  });
});

describe('photos as icons (owner, 2026-12-13)', () => {
  /** A painter whose `shrink` answers as the real one would for a photo or cut-out, or for a plain drawing. */
  const painter = (answer: { drawing: boolean } | undefined, drawn: unknown[][] = []): IconPainter => ({
    toPng: (...args) => {
      drawn.push(args);
      return Promise.resolve(btoa('png'));
    },
    shrink: () => Promise.resolve(answer && { pngBase64: btoa('\x89PNG small'), ...answer }),
  });
  async function openWith(p: IconPainter) {
    const fake = createFakeAdapters();
    render(<App adapters={fake} start="icons" iconPainter={p} />);
    await screen.findByText('Spicetify 2.46.7');
    return fake;
  }
  const choose = (name: string) => {
    openGroupOf(name);
    openChoices(name);
  };
  const upload = (name: string, bytes: number, type: string) => {
    const file = new File([new Uint8Array(bytes)], name, { type });
    fireEvent.change(screenUi().getByLabelText(I.upload), { target: { files: [file] } });
  };
  const saves = (fake: FakeAdapters) => fake.calls.filter((c) => c.method === 'saveIconFile');

  it('regression: a big JPG photo is accepted, made small, and keeps its own colours', async () => {
    const fake = await openWith(painter({ drawing: false }));
    choose(ICONS.heart);
    upload('me.JPG', 3_000_000, 'image/jpeg');
    expect(await screen.findByText(I.savedPhoto)).toBeTruthy();
    const [saved] = saves(fake);
    expect(saved?.method === 'saveIconFile' && saved.kind).toBe('png');
    await applyNow(fake);
    // "Colour it like my theme" is ticked, yet a photo as a stencil would be a blank block.
    expect(appliedCss(fake)).toMatch(/background: url\("data:image\/png;base64,/);
    expect(appliedCss(fake)).not.toMatch(/mask: url\("data:image\/png/);
  });

  it('a plain drawing (one dark, light or grey shape) takes the button’s colour', async () => {
    const fake = await openWith(painter({ drawing: true }));
    choose(ICONS.heart);
    upload('mark.png', 2000, 'image/png');
    await screen.findByText(I.saved);
    await applyNow(fake);
    expect(appliedCss(fake)).toMatch(/mask: url\("data:image\/png;base64,/);
  });

  const box = () => screenUi().getByRole<HTMLInputElement>('checkbox', { name: I.stencil });

  it('regression: the box shows how the picture is drawn, and ticking it changes the picture at once', async () => {
    const fake = await openWith(painter({ drawing: false }));
    choose(ICONS.heart);
    upload('me.png', 2000, 'image/png');
    await screen.findByText(I.savedPhoto);
    expect(box().checked).toBe(false);
    fireEvent.click(box());
    expect(box().checked).toBe(true);
    await applyNow(fake);
    expect(appliedCss(fake)).toMatch(/mask: url\("data:image\/png;base64,/);
    fireEvent.click(box());
    await applyNow(fake);
    expect(appliedCss(fake)).toMatch(/background: url\("data:image\/png;base64,/);
  });

  it('regression: the icon’s tile shows a picture in its own colours, not as a one-colour shape', async () => {
    await openWith(painter({ drawing: false }));
    choose(ICONS.heart);
    upload('me.png', 2000, 'image/png');
    await screen.findByText(I.savedPhoto);
    await waitFor(() => {
      const tile = document.querySelector<HTMLElement>('.icon-sample-picture');
      expect(tile?.style.backgroundImage).toContain('data:image/png');
      expect(tile?.style.maskImage).toBe('');
    });
  });

  it('says so when the picture cannot be opened, or is far too big, and saves nothing', async () => {
    const fake = await openWith(painter(undefined));
    choose(ICONS.heart);
    upload('broken.jpg', 100, 'image/jpeg');
    expect(await screen.findByText(I.badPicture)).toBeTruthy();
    upload('huge.jpg', 31 * 1024 * 1024, 'image/jpeg');
    expect(await screen.findByText(I.photoTooBig)).toBeTruthy();
    expect(saves(fake)).toHaveLength(0);
  });

  it('regression: the logo says it is for the shortcut only, and the look-alike shows no logo', async () => {
    await openWith(painter({ drawing: false }));
    openGroup('Desktop shortcut');
    expect(screenUi().getByText(I.shortcutOnly)).toBeTruthy();
    fireEvent.click(pack('Bold'));
    expect(screen.getByTestId('preview').querySelector('[data-icon="logo"]')).toBeNull();
  });

  it('a new logo picture is drawn on the shortcut as it is, and the old “Done” does not linger', async () => {
    const drawn: unknown[][] = [];
    await openWith(painter({ drawing: false }, drawn));
    openGroup('Desktop shortcut');
    fireEvent.click(screen.getByRole('button', { name: I.shortcutMake }));
    await screen.findByText(I.shortcutDone);
    choose(ICONS.logo);
    upload('me.jpg', 100, 'image/jpeg');
    expect(await screen.findByText(I.savedLogo)).toBeTruthy();
    expect(screen.queryByText(I.shortcutDone)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: I.shortcutMake }));
    await screen.findByText(I.shortcutDone);
    expect(drawn.at(-1)?.[3]).toBe('picture');
  });

  it('regression: your own picture gets no square behind it on the shortcut; a pack logo keeps one', async () => {
    const drawn: unknown[][] = [];
    await openWith(painter({ drawing: false }, drawn));
    openGroup('Desktop shortcut');
    fireEvent.click(screen.getByRole('button', { name: I.shortcutMake }));
    await screen.findByText(I.shortcutDone);
    expect(drawn.at(-1)?.[2]).toMatch(/^#/);
    choose(ICONS.logo);
    upload('me.png', 100, 'image/png');
    await screen.findByText(I.savedLogo);
    fireEvent.click(screen.getByRole('button', { name: I.shortcutMake }));
    await screen.findByText(I.shortcutDone);
    expect(drawn.at(-1)?.[2]).toBeUndefined();
  });
});
