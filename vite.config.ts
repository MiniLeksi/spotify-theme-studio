// Vite builds the UI; Vitest (configured below) runs the unit and integration tests.
// Port 1420 + strictPort is Tauri's convention: tauri.conf.json `devUrl` points here, so the port must not drift.
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  clearScreen: false, // keep Rust compiler output visible during `npm run dev`
  server: {
    port: 1420,
    strictPort: true,
    watch: { ignored: ['**/src-tauri/**'] },
  },
  build: { target: 'es2022' },
  test: {
    setupFiles: ['tests/setup.ts'],
    // Two projects so `npm test` (fast, unit) and `npm run test:integration` can run separately (docs/reference/testing.md).
    projects: [
      {
        extends: true,
        test: { name: 'unit', include: ['src/**/*.test.{ts,tsx}'], environment: 'node' },
      },
      {
        extends: true,
        test: { name: 'integration', include: ['tests/integration/**/*.test.{ts,tsx}'], environment: 'node' },
      },
      {
        // Budgets (testing.md §3). One file at a time so timings don't compete for the CPU.
        extends: true,
        test: {
          name: 'perf',
          include: ['tests/perf/**/*.perf.test.{ts,tsx}'],
          environment: 'node',
          fileParallelism: false,
        },
      },
    ],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/**/*.testkit.ts', 'src/main.tsx', 'src/**/*.d.ts'],
      // Floors from CLAUDE.md §4a: engine ≥ 95 %, everything ≥ 80 %. `npm run coverage` fails below them.
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 80,
        statements: 80,
        'src/engine/**': { lines: 95, functions: 95, branches: 95, statements: 95 },
      },
    },
  },
});
