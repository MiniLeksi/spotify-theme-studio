import { describe, expect, it } from 'vitest';
import { MENU_DEFAULTS } from '../engine/menus';
import { TEMPLATES } from '../engine/templates';
import { menuPreviewStyle } from './menuPreview';

const colours = (TEMPLATES[0] as (typeof TEMPLATES)[number]).colours;

describe('menuPreviewStyle', () => {
  it('draws nothing special for Normal or for a design without the setting', () => {
    expect(menuPreviewStyle(colours, undefined)).toBeUndefined();
    expect(menuPreviewStyle(colours, { style: 'normal', clarity: 0.5, blur: 9 })).toBeUndefined();
  });

  it('frosted: a see-through menu colour over a blurred backdrop', () => {
    const style = menuPreviewStyle(colours, { style: 'frosted', ...MENU_DEFAULTS.frosted });
    expect(style?.backdropFilter).toBe('blur(14px)');
    expect(String(style?.backgroundColor)).toMatch(/^rgba\(\d+, \d+, \d+, 0\.55\)$/);
  });

  it('tinted: an accent wash, and no blur', () => {
    const style = menuPreviewStyle(colours, { style: 'tinted', ...MENU_DEFAULTS.tinted });
    expect(String(style?.backgroundImage)).toContain('linear-gradient(rgba(');
    expect(style?.backdropFilter).toBeUndefined();
  });

  it('applies the same readability limit as the real CSS (an impossible design gets a solid menu)', () => {
    const awful = { ...colours, 'main-elevated': '#ffffff', sidebar: '#ffffff', main: '#ffffff', text: '#ffffff' };
    expect(String(menuPreviewStyle(awful, { style: 'frosted', clarity: 0.85, blur: 5 })?.backgroundColor)).toMatch(
      /, 1\)$/,
    );
  });
});
