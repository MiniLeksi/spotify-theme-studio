// Runs before every test file. Testing Library only auto-cleans when Vitest globals are on (they are off here),
// so unmount rendered components after each test to keep tests independent.
import { afterEach } from 'vitest';

afterEach(async () => {
  if (typeof document === 'undefined') return; // node-environment tests render nothing
  const { cleanup } = await import('@testing-library/react');
  cleanup();
});
