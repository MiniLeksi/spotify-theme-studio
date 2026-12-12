// @vitest-environment jsdom
// The Photo screen (I-004 U-03, U-04): choose a picture, pick the accent, wallpaper controls, Apply, save and edit again.
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createFakeAdapters, FAKE_IMAGE_URI, type FakeAdapters } from '../adapters/fake';
import { App } from './App';
import { homeTile, openScreen } from './navigate.testkit';
import { PHOTO_TEXT as T, TEXT } from './messages';
import { checkPhotoFile, type LoadedPhoto, type PhotoReader } from './photo';

beforeEach(() => {
  window.localStorage.clear();
});
afterEach(cleanup);

function halves(left: [number, number, number], right: [number, number, number]) {
  const pixels = new Uint8ClampedArray(16 * 16 * 4);
  for (let y = 0; y < 16; y += 1)
    for (let x = 0; x < 16; x += 1) {
      const c = x < 8 ? left : right;
      pixels.set([c[0], c[1], c[2], 255], (y * 16 + x) * 4);
    }
  return pixels;
}
const RED_BLUE = halves([200, 40, 40], [30, 60, 160]);
const WHITE = halves([255, 255, 255], [250, 250, 250]);

function reader(pixels: ReturnType<typeof halves> = RED_BLUE) {
  const photo: LoadedPhoto = {
    key: 'abcdef12',
    pixels,
    width: 16,
    height: 16,
    jpegBase64: '/9j/AAAA',
    dataUri: 'data:image/jpeg;base64,/9j/AAAA',
  };
  const seen: string[] = [];
  const photos: PhotoReader = {
    read: (file) => {
      const problem = checkPhotoFile(file);
      seen.push(`read:${file.name}`);
      return Promise.resolve(problem ? { ok: false, problem } : { ok: true, photo });
    },
    fromDataUri: (uri) => {
      seen.push(`fromDataUri:${uri}`);
      return Promise.resolve({ ok: true, photo });
    },
  };
  return { photos, seen };
}

async function open(
  options: { pixels?: ReturnType<typeof halves>; fake?: FakeAdapters; start?: 'photo' | 'colour' | 'designs' } = {},
) {
  const fake = options.fake ?? createFakeAdapters();
  const r = reader(options.pixels);
  render(<App adapters={fake} photos={r.photos} start={options.start ?? 'photo'} />);
  await screen.findByText('Spicetify 2.46.7');
  return { fake, ...r };
}
const pick = (name = 'holiday.jpg', type = 'image/jpeg', size = 5000) => {
  const file = new File([new Uint8Array(1)], name, { type });
  Object.defineProperty(file, 'size', { value: size });
  fireEvent.change(screen.getByLabelText(T.inputLabel), { target: { files: [file] } });
};
const button = () =>
  document.querySelector<HTMLElement>('[data-testid="preview"]')?.style.getPropertyValue('--spice-button');
const lastApply = (fake: FakeAdapters) => {
  const call = fake.calls.filter((c) => c.method === 'applyTheme').at(-1);
  return call?.method === 'applyTheme' ? call : undefined;
};

describe('Photo screen', () => {
  it('is reachable from the top bar and asks for a picture first', async () => {
    await open({ start: 'colour' });
    openScreen(TEXT.sources.photo);
    expect(screen.getByText(T.drop)).toBeTruthy();
    expect(screen.queryByText(T.swatchesLabel)).toBeNull();
  });

  it('stays closed (coming soon) when the window cannot read pictures', async () => {
    render(<App adapters={createFakeAdapters()} start="colour" />);
    await screen.findByText('Spicetify 2.46.7');
    fireEvent.click(screen.getByRole('button', { name: 'Home' }));
    expect(homeTile(TEXT.sources.photo)).toHaveProperty('disabled', true);
  });

  it('a chosen picture shows its colours, and the preview takes them', async () => {
    await open();
    const before = button();
    pick();
    const swatches = await screen.findAllByRole('button', { name: /^Use #[0-9a-f]{6} as the accent$/ });
    expect(swatches.length).toBeGreaterThanOrEqual(2);
    await waitFor(() => {
      expect(button()).not.toBe(before);
    });
  });

  it('clicking another swatch makes it the accent and recolours the preview', async () => {
    await open();
    pick();
    const swatches = await screen.findAllByRole('button', { name: /as the accent$/ });
    const pressed = swatches.findIndex((s) => s.getAttribute('aria-pressed') === 'true');
    const other = swatches.findIndex((_, i) => i !== pressed);
    const was = button();
    fireEvent.click(swatches[other] as HTMLElement);
    expect(swatches[other]?.getAttribute('aria-pressed')).toBe('true');
    expect(button()).not.toBe(was);
  });

  it('says in plain words when the file is not a usable picture, and keeps what was there', async () => {
    await open();
    pick('notes.gif', 'image/gif');
    expect((await screen.findByRole('alert')).textContent).toBe(T.problems.type);
    pick('huge.jpg', 'image/jpeg', 31 * 1024 * 1024);
    expect((await screen.findByRole('alert')).textContent).toBe(T.problems.size);
    pick();
    await screen.findByText(T.swatchesLabel);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('a dropped file works like a chosen one', async () => {
    await open();
    const file = new File([new Uint8Array(1)], 'drop.png', { type: 'image/png' });
    fireEvent.drop(screen.getByText(T.drop), { dataTransfer: { files: [file] } });
    await screen.findByText(T.swatchesLabel);
  });
});

describe('wallpaper controls', () => {
  it('the wallpaper is off until switched on; then the preview shows it with the blur and darkening chosen', async () => {
    await open();
    pick();
    await screen.findByText(T.swatchesLabel);
    expect(screen.queryByTestId('preview-wallpaper')).toBeNull();
    fireEvent.click(screen.getByRole('checkbox', { name: T.wallpaperOn }));
    const wall = screen.getByTestId('preview-wallpaper');
    expect(wall.style.filter).toContain('blur(16px)');
    fireEvent.change(screen.getByRole('slider', { name: T.blur }), { target: { value: '30' } });
    expect(screen.getByTestId('preview-wallpaper').style.filter).toContain('blur(30px)');
    fireEvent.click(screen.getByRole('radio', { name: T.filters.vivid }));
    expect(screen.getByTestId('preview-wallpaper').style.filter).toContain('saturate');
  });

  it('a white photo: the engine raises the darkening, the slider shows what is really used, and a note says so', async () => {
    await open({ pixels: WHITE });
    pick();
    await screen.findByText(T.swatchesLabel);
    fireEvent.click(screen.getByRole('checkbox', { name: T.wallpaperOn }));
    fireEvent.change(screen.getByRole('slider', { name: T.darken }), { target: { value: '0' } });
    const slider = screen.getByRole<HTMLInputElement>('slider', { name: T.darken });
    expect(Number(slider.value)).toBeGreaterThan(0);
    expect(screen.getAllByRole('status').some((n) => /dark|light/i.test(n.textContent))).toBe(true);
  });
});

describe('Apply with a photo', () => {
  it('saves the picture, then writes a design that uses its colours and (when on) the wallpaper', async () => {
    const { fake } = await open();
    pick();
    await screen.findByText(T.swatchesLabel);
    fireEvent.click(screen.getByRole('checkbox', { name: T.wallpaperOn }));
    fireEvent.click(screen.getByRole('button', { name: TEXT.apply }));
    await screen.findByText(TEXT.applied);
    expect(fake.calls).toContainEqual({ method: 'saveImage', jpegBase64: '/9j/AAAA' });
    const call = lastApply(fake);
    expect(call?.id).toMatch(/^photo-abcdef12-a\d-da00$/);
    expect(call?.files.userCss).toContain(FAKE_IMAGE_URI);
    expect(call?.files.userCss).toContain('backdrop-filter');
  });

  it('without the wallpaper the picture only gives its colours', async () => {
    const { fake } = await open();
    pick();
    await screen.findByText(T.swatchesLabel);
    fireEvent.click(screen.getByRole('button', { name: TEXT.apply }));
    await screen.findByText(TEXT.applied);
    expect(lastApply(fake)?.files.userCss).not.toContain('data:image/jpeg');
  });

  it('when the picture cannot be saved nothing is applied and the plain message shows', async () => {
    const fake = createFakeAdapters();
    fake.fail('saveImage', { kind: 'file-io', detail: 'disk full' });
    await open({ fake });
    pick();
    await screen.findByText(T.swatchesLabel);
    fireEvent.click(screen.getByRole('button', { name: TEXT.apply }));
    await waitFor(() => {
      expect(screen.getAllByRole('status').some((n) => /file|disk|save/i.test(n.textContent))).toBe(true);
    });
    expect(lastApply(fake)).toBeUndefined();
  });

  it('a design too big for Spotify is refused with its plain message, and nothing else happens', async () => {
    const fake = createFakeAdapters();
    const small = fake.readAsset.bind(fake);
    await open({ fake });
    fake.readAsset = async (path) =>
      path.startsWith('images/') ? { ok: true, value: `data:image/jpeg;base64,${'A'.repeat(2_000_000)}` } : small(path);
    pick();
    await screen.findByText(T.swatchesLabel);
    fireEvent.click(screen.getByRole('checkbox', { name: T.wallpaperOn }));
    fireEvent.click(screen.getByRole('button', { name: TEXT.apply }));
    await waitFor(() => {
      expect(screen.getAllByRole('status').some((n) => /big|large|limit|size/i.test(n.textContent))).toBe(true);
    });
    expect(lastApply(fake)).toBeUndefined();
  });
});

describe('saving and editing a photo design', () => {
  it('is saved with its picture, and Edit brings the picture, accent and wallpaper back', async () => {
    const { fake, seen } = await open();
    pick();
    await screen.findByText(T.swatchesLabel);
    const swatches = screen.getAllByRole('button', { name: /as the accent$/ });
    fireEvent.click(swatches[1] as HTMLElement);
    fireEvent.click(screen.getByRole('checkbox', { name: T.wallpaperOn }));
    fireEvent.change(screen.getByRole('slider', { name: T.blur }), { target: { value: '33' } });

    openScreen('My designs');
    fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), { target: { value: 'Holiday' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save design' }));
    await screen.findByText('Saved as "Holiday".');
    expect(fake.calls.some((c) => c.method === 'saveImage')).toBe(true);
    const stored = fake.calls.find((c) => c.method === 'saveDesign');
    expect(stored?.method === 'saveDesign' && stored.json).toContain('"kind": "photo"');

    fireEvent.click(within(screen.getByRole('listitem', { name: 'Holiday' })).getByRole('button', { name: 'Edit' }));
    await screen.findByText(T.swatchesLabel);
    expect(seen.some((s) => s.startsWith('fromDataUri:'))).toBe(true);
    expect(screen.getByRole<HTMLInputElement>('checkbox', { name: T.wallpaperOn }).checked).toBe(true);
    expect(screen.getByRole<HTMLInputElement>('slider', { name: T.blur }).value).toBe('33');
    const again = screen.getAllByRole('button', { name: /as the accent$/ });
    expect(again[1]?.getAttribute('aria-pressed')).toBe('true');
  });
});

describe('leaving the photo', () => {
  it('picking a colour on the One colour screen goes back to a one-colour design', async () => {
    const { fake } = await open();
    pick();
    await screen.findByText(T.swatchesLabel);
    openScreen(TEXT.sources.colour);
    fireEvent.change(document.querySelector('input[type=color]') as HTMLInputElement, { target: { value: '#336699' } });
    fireEvent.click(screen.getByRole('button', { name: TEXT.apply }));
    await screen.findByText(TEXT.applied);
    expect(lastApply(fake)?.id).toMatch(/^one-colour-336699/);
    expect(fake.calls.some((c) => c.method === 'saveImage')).toBe(false);
  });
});

describe('regression: the photo stays in the preview while you change things', () => {
  it('keeps the wallpaper when the Part editor brings up the compare view', async () => {
    await open();
    pick();
    await screen.findByText(T.swatchesLabel);
    fireEvent.click(screen.getByRole('checkbox', { name: T.wallpaperOn }));
    const wall = () => document.querySelector('[data-testid="preview"] [data-testid="preview-wallpaper"]');
    expect(wall()).toBeTruthy();
    openScreen('Part editor');
    expect(screen.getByRole('button', { name: 'Compare' }).getAttribute('aria-pressed')).toBe('true');
    expect(wall()).toBeTruthy();
  });

  it('says so when a saved photo design’s picture cannot be opened, instead of doing nothing', async () => {
    const fake = createFakeAdapters();
    await open({ fake });
    pick();
    await screen.findByText(T.swatchesLabel);
    openScreen('My designs');
    fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), { target: { value: 'Holiday' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save design' }));
    await screen.findByText('Saved as "Holiday".');
    fake.readAsset = () => Promise.resolve({ ok: false, error: { kind: 'unknown', detail: 'gone' } });
    fireEvent.click(within(screen.getByRole('listitem', { name: 'Holiday' })).getByRole('button', { name: 'Edit' }));
    await screen.findByText('The picture of "Holiday" could not be opened.');
  });
});
