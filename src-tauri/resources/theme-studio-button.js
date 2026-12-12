// Morphfy JS Atelier's button in Spotify (ADR-0025). It only asks the waiting helper on this PC to open Morphfy JS Atelier.
// Added and removed from Morphfy JS Atelier's Settings; do not edit: it is written again every time the button is added.
/* global Spicetify -- provided by Spotify once Spicetify has been applied */
(function themeStudioButton() {
  if (!window.Spicetify || !Spicetify.Topbar || !Spicetify.showNotification) {
    setTimeout(themeStudioButton, 300);
    return;
  }
  // A painter's palette with three dabs of paint.
  const icon =
    '<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" fill-rule="evenodd">' +
    '<path d="M8 1a7 7 0 1 0 0 14c1 0 1.6-.6 1.6-1.4 0-.8-.7-1-.7-1.8 0-.7.6-1.2 1.3-1.2H12a3 3 0 0 0 3-3C15 3.9 11.9 1 8 1Z' +
    'M4.6 6.2a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4Z M7 3.4a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4Z' +
    'M10.6 4.4a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4Z"/></svg>';
  new Spicetify.Topbar.Button('Morphfy JS Atelier', icon, () => {
    fetch('http://127.0.0.1:47821/open', { method: 'POST' })
      .then((reply) => {
        if (!reply.ok) throw new Error(String(reply.status));
      })
      .catch(() => {
        Spicetify.showNotification('Morphfy JS Atelier did not answer. Open it once, then try again.', true);
      });
  });
})();
