import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { windowControls } from './index';
import { createFakeWindow, tauriWindow } from './windowControls';

vi.mock('@tauri-apps/api/window', () => ({ getCurrentWindow: vi.fn() }));
const mockedWindow = vi.mocked(getCurrentWindow);

function nativeWindow(over: Record<string, unknown> = {}) {
  const native = {
    minimize: vi.fn().mockResolvedValue(undefined),
    toggleMaximize: vi.fn().mockResolvedValue(undefined),
    close: vi.fn().mockResolvedValue(undefined),
    isMaximized: vi.fn().mockResolvedValue(true),
    ...over,
  };
  mockedWindow.mockReturnValue(native as unknown as ReturnType<typeof getCurrentWindow>);
  return native;
}

beforeEach(() => {
  mockedWindow.mockReset();
});

describe('tauriWindow', () => {
  it('passes each button through to the real window', async () => {
    const native = nativeWindow();
    await tauriWindow.minimize();
    await tauriWindow.toggleMaximize();
    await tauriWindow.close();
    expect(native.minimize).toHaveBeenCalledOnce();
    expect(native.toggleMaximize).toHaveBeenCalledOnce();
    expect(native.close).toHaveBeenCalledOnce();
    expect(await tauriWindow.isMaximized()).toBe(true);
  });

  it('a window call that fails never throws into the UI (and not maximized is the safe answer)', async () => {
    nativeWindow({
      minimize: vi.fn().mockRejectedValue(new Error('denied')),
      isMaximized: vi.fn().mockRejectedValue(new Error('denied')),
    });
    await expect(tauriWindow.minimize()).resolves.toBeUndefined();
    expect(await tauriWindow.isMaximized()).toBe(false);
  });
});

describe('createFakeWindow', () => {
  it('records the buttons and flips maximized on each toggle', async () => {
    const fake = createFakeWindow();
    expect(await fake.isMaximized()).toBe(false);
    await fake.toggleMaximize();
    expect(await fake.isMaximized()).toBe(true);
    await fake.toggleMaximize();
    expect(await fake.isMaximized()).toBe(false);
    await fake.minimize();
    await fake.close();
    expect(fake.calls).toEqual(['toggleMaximize', 'toggleMaximize', 'minimize', 'close']);
  });
});

describe('windowControls()', () => {
  it('is the real window inside Tauri and the fake in a plain browser', () => {
    expect(windowControls({ __TAURI_INTERNALS__: {} })).toBe(tauriWindow);
    expect(windowControls({})).not.toBe(tauriWindow);
  });
});
