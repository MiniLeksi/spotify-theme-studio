// Entry point: mounts the React app into index.html's #root.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { adapters, windowControls } from './adapters';
import { App, type View } from './ui/App';
import { canvasPhotoReader } from './ui/photoCanvas';
import { canvasIconPainter } from './ui/iconPainter';
import { createSoundPlayer } from './ui/sounds';
// The window's own fonts, bundled so the app needs no internet (owner approved the download, 2026-12-11).
import '@fontsource-variable/big-shoulders-display';
import '@fontsource-variable/figtree';
// The welcome's lettering (already in the project as a bundled font option).
import '@fontsource-variable/playfair-display';
// The welcome's script lettering.
import '@fontsource/ballet';
import '@fontsource/pinyon-script';

/** The first page: the studio with every menu folded. `?start=colour` (and the other menu names) opens that menu at the start, for the browser tests, like `?pc=`. */
function startView(search: string): View {
  const wanted = new URLSearchParams(search).get('start');
  const views: readonly View[] = [
    'home',
    'templates',
    'photo',
    'colour',
    'parts',
    'icons',
    'menus',
    'buttons',
    'designs',
    'settings',
  ];
  return views.find((v) => v === wanted) ?? 'home';
}

const root = document.getElementById('root');
if (!root) throw new Error('index.html is missing <div id="root">');

createRoot(root).render(
  <StrictMode>
    <App
      adapters={adapters()}
      window={windowControls()}
      photos={canvasPhotoReader()}
      iconPainter={canvasIconPainter()}
      start={startView(window.location.search)}
      sounds={createSoundPlayer({ makeContext: () => new AudioContext(), random: Math.random, now: Date.now })}
    />
  </StrictMode>,
);
