// End-to-end owner journeys (docs/reference/testing.md §1) against the Vite UI in a real browser.
// Uses the Edge that is already installed (channel "msedge"): the app's own window is Edge WebView2,
// so this is the closest browser to the real thing, and no extra browser has to be downloaded.
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  forbidOnly: true, // a stray test.only must never silently skip the rest
  retries: 0, // flaky = bug (CLAUDE.md §4a): no automatic retries
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:1420',
    channel: 'msedge',
    headless: true,
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run vite:dev',
    url: 'http://localhost:1420',
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
