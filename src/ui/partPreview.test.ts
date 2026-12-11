import { describe, expect, it } from 'vitest';
import type { FontRef } from '../engine/theme';
import { PREVIEW_SCALE, previewStyle } from './partPreview';

const fonts: FontRef[] = [{ id: 'win-georgia', family: 'Georgia', source: 'windows', weights: [400, 700] }];

describe('previewStyle', () => {
  it('gives nothing for a part without a style or a switched-off one', () => {
    expect(previewStyle('song-titles', undefined, fonts)).toEqual({});
    expect(previewStyle('song-titles', { off: true, size: 30 }, fonts)).toEqual({});
  });

  it('draws text parts: font, scaled size, weight, colour and a text shadow', () => {
    const style = previewStyle(
      'song-titles',
      {
        font: 'win-georgia',
        size: 20,
        weight: 700,
        colour: '#ffaa00',
        glow: { blur: 8, colour: '#ffaa00', opacity: 0.5 },
      },
      fonts,
    );
    expect(style.fontFamily).toBe('"Georgia", sans-serif');
    expect(style.fontSize).toBe(`${String(20 * PREVIEW_SCALE)}px`);
    expect(style.fontWeight).toBe(700);
    expect(style.color).toBe('#ffaa00');
    expect(style.textShadow).toBe('0px 0px 8px rgba(255, 170, 0, 0.5)');
  });

  it('only draws what the catalogue allows (a surface has no font size)', () => {
    const style = previewStyle('cards', { size: 40, radius: 20, colour: '#223344' }, fonts);
    expect(style.fontSize).toBeUndefined();
    expect(style.borderRadius).toBe('20px');
    expect(style.backgroundColor).toBe('#223344');
  });

  it('draws buttons with a readable label, borders and box shadows', () => {
    const style = previewStyle(
      'play-button',
      {
        colour: '#ffffff',
        border: { width: 2, colour: '#ff0000', style: 'dashed' },
        shadow: { x: 1, y: 2, blur: 3, colour: '#000000', opacity: 0.4 },
      },
      fonts,
    );
    expect(style.backgroundColor).toBe('#ffffff');
    expect(style.color).toBe('#000000');
    expect(style.border).toBe('2px dashed #ff0000');
    expect(style.boxShadow).toBe('1px 2px 3px rgba(0, 0, 0, 0.4)');
  });

  it('draws icons with a drop shadow filter and spacing as padding', () => {
    const icon = previewStyle(
      'round-buttons',
      { shadow: { x: 0, y: 1, blur: 2, colour: '#000000', opacity: 1 } },
      fonts,
    );
    expect(icon.filter).toBe('drop-shadow(0px 1px 2px rgba(0, 0, 0, 1))');
    expect(previewStyle('cards', { spacing: 12 }, fonts).padding).toBe('12px');
  });

  it('ignores a font the design does not list', () => {
    expect(previewStyle('song-titles', { font: 'missing' }, fonts).fontFamily).toBeUndefined();
  });
});
