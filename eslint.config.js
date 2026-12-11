// ESLint flat config. Type-aware rules (strictTypeChecked) catch real bugs such as floating promises;
// the `no-restricted-imports` blocks turn the layer rules in docs/explanation/architecture.md into lint errors,
// so breaking them fails `npm run check` instead of relying on review.
import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      'dist/',
      'coverage/',
      'node_modules/',
      'src-tauri/target/',
      'src-tauri/gen/',
      'prototypes/',
      'scripts/*.mjs',
      'spike/',
      'test-results/',
      'tests/.tmp/',
      'tests/fixtures/fake-spicetify/target/',
      '.tools/',
      'playwright-report/',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      ecmaVersion: 2023,
      globals: { ...globals.browser },
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
  },
  {
    // Plain JS files (this config) are not part of the TypeScript program, so type-aware rules can't run on them.
    files: ['**/*.js'],
    ...tseslint.configs.disableTypeChecked,
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ...reactHooks.configs.flat['recommended-latest'],
  },
  {
    // Config files and test tooling run in Node.
    files: ['*.config.{js,ts}', 'tests/**/*.{ts,tsx}'],
    languageOptions: { globals: { ...globals.node } },
  },
  {
    // Rule 6a: the engine is pure. It may import only other engine files.
    // src/engine is deliberately flat: any `../` import leaves it. (A future sub-folder would be flagged even for
    // engine-internal `../` imports: a safe false alarm, verified when this rule was written.)
    files: ['src/engine/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['../*', '!../engine/*'], message: 'src/engine is pure: import only from src/engine.' },
            {
              group: ['@tauri-apps/*', 'react', 'react-dom', 'react/*'],
              message: 'src/engine is pure: no Tauri, no React.',
            },
          ],
        },
      ],
    },
  },
  {
    // Rule 6b: the UI never calls Tauri directly; it goes through src/adapters.
    files: ['src/ui/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [{ group: ['@tauri-apps/*'], message: 'src/ui must not call Tauri directly: use src/adapters.' }] },
      ],
    },
  },
);
