import { APP_TITLE } from './messages';

/**
 * The app's root component. For now it only shows the app name; the "Mixing desk" shell
 * (docs/explanation/visual-design.md) replaces this in I-002 U-06.
 *
 * @example
 * createRoot(document.getElementById('root')!).render(<App />);
 */
export function App() {
  return (
    <main>
      <h1>{APP_TITLE}</h1>
    </main>
  );
}
