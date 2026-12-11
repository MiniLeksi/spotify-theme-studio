import { describe, expect, it } from 'vitest';
import { checkReadability } from './contrast';
import { BUNDLED_FONTS } from './fonts';
import { PART_CATALOGUE, PART_IDS } from './parts';
import { renderSpicetifyTheme } from './render';
import { parseTheme, serialiseTheme } from './theme';
import { TEMPLATES, templateById } from './templates';

const URI = 'data:font/woff2;base64,d09GMgABAAAAAA';

describe('TEMPLATES', () => {
  it('has the eight designs from the plan, with unique ids', () => {
    expect(TEMPLATES.map((t) => t.name)).toEqual([
      'Midnight',
      'Ember',
      'Moss',
      'Sakura',
      'Ocean',
      'Lilac',
      'Graphite',
      'Paper light',
    ]);
    expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(8);
  });

  for (const template of TEMPLATES) {
    describe(template.name, () => {
      it('is a built-in template and a valid design file (the id rule included)', () => {
        expect(template.builtIn).toBe(true);
        expect(template.source.kind).toBe('template');
        const parsed = parseTheme(JSON.parse(serialiseTheme(template)));
        expect(parsed.ok).toBe(true);
      });

      it('is readable as designed: no adjustments needed, no readability failures', () => {
        expect(template.adjustments).toEqual([]);
        expect(checkReadability(template.colours)).toEqual([]);
      });

      it('remembers its accent colour as the source seed', () => {
        if (template.source.kind !== 'template') throw new Error('not a template');
        expect(template.source.templateId).toBe(template.id);
        expect(template.source.seed).toMatch(/^#[0-9a-f]{6}$/);
      });

      it('only uses bundled fonts that exist, and every part font is one of its fonts', () => {
        for (const font of template.fonts) {
          const bundled = BUNDLED_FONTS.find((b) => b.id === font.id);
          expect(bundled, font.id).toBeDefined();
          expect(font).toEqual({
            id: bundled?.id,
            family: bundled?.family,
            source: 'bundled',
            file: bundled?.file,
            weights: bundled?.weights,
          });
        }
        for (const style of Object.values(template.parts)) {
          if (style.font !== undefined) expect(template.fonts.map((f) => f.id)).toContain(style.font);
        }
      });

      it('only styles parts with what each part allows', () => {
        for (const id of PART_IDS) {
          const style = template.parts[id];
          if (!style) continue;
          for (const key of Object.keys(style)) {
            if (key === 'from' || key === 'off' || key === 'force') continue;
            expect(PART_CATALOGUE[id].allows as readonly string[], `${id}.${key}`).toContain(key);
          }
        }
      });

      it('renders to Spicetify files (with the fonts embedded)', () => {
        const fonts = Object.fromEntries(template.fonts.map((f) => [f.id, URI]));
        const files = renderSpicetifyTheme(template, { fonts });
        expect(files.colorIni).toContain(`[${template.id}]`);
        expect(files.userCss.length).toBeGreaterThan(500);
      });
    });
  }

  it('templateById finds each one and nothing else', () => {
    for (const t of TEMPLATES) expect(templateById(t.id)).toBe(t);
    expect(templateById('nope-0000')).toBeUndefined();
    expect(templateById('constructor')).toBeUndefined();
  });

  it('there is one light template and the rest are dark', () => {
    expect(TEMPLATES.filter((t) => t.mode === 'light').map((t) => t.name)).toEqual(['Paper light']);
  });
});
