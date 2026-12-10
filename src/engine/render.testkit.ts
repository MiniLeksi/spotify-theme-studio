// Test helper: find rule blocks in generated user.css by selector, so tests assert on one block at a time instead of
// on brittle positions in the whole file. Only imported by tests.
import { renderSpicetifyTheme, type RenderAssets } from './render';
import type { Theme } from './theme';

export interface RenderedCss {
  /** The body of the rule whose selector list is exactly `selector` (throws if absent, so a typo fails loudly). */
  block(selector: string): string;
  /** The whole rule (selectors + body) of the first rule whose selector list includes `selector`. */
  blockContaining(selector: string): string;
  /** The bodies of every rule whose selector list is exactly `selector`, in file order. */
  blocks(selector: string): string[];
}

/** Renders `theme` and returns block finders over its user.css. */
export function render(theme: Theme, assets?: RenderAssets): RenderedCss {
  const css = renderSpicetifyTheme(theme, assets).userCss;
  const rules = [...css.matchAll(/(^|\n)([^{}/]*?)\s*\{([^{}]*)\}/g)].map((m) => ({
    selectors: (m[2] ?? '').trim(),
    body: m[3] ?? '',
  }));
  return {
    block(selector) {
      const rule = rules.find((r) => r.selectors === selector);
      if (!rule) throw new Error(`no rule with selector ${JSON.stringify(selector)}`);
      return rule.body;
    },
    blocks(selector) {
      return rules.filter((r) => r.selectors === selector).map((r) => r.body);
    },
    blockContaining(selector) {
      const rule = rules.find((r) => r.selectors.split(/,\s*/).includes(selector));
      if (!rule) throw new Error(`no rule including selector ${JSON.stringify(selector)}`);
      return `${rule.selectors} {${rule.body}}`;
    },
  };
}
