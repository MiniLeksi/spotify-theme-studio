import { describe, expect, it } from 'vitest';
import { isDrawing } from './iconPainter';

/** RGBA pixels, four numbers each. */
const pixels = (...list: [number, number, number, number][]) => new Uint8ClampedArray(list.flat());
const CLEAR: [number, number, number, number] = [0, 0, 0, 0];

describe('isDrawing: may a picture take the button’s colour?', () => {
  it('yes for one black, white or grey shape on a see-through background, soft edges and all', () => {
    expect(isDrawing(pixels(CLEAR, [0, 0, 0, 255], [6, 6, 6, 140]))).toBe(true);
    expect(isDrawing(pixels(CLEAR, [255, 255, 255, 255]))).toBe(true);
    expect(isDrawing(pixels(CLEAR, [128, 128, 130, 255]))).toBe(true);
  });

  it('regression: no for a picture with its own colours, even one with see-through parts', () => {
    expect(isDrawing(pixels(CLEAR, [224, 16, 16, 255]))).toBe(false);
    expect(isDrawing(pixels(CLEAR, [0, 0, 0, 255], [16, 48, 224, 255]))).toBe(false);
  });

  it('no for a black-and-white picture: its detail would be lost in one colour', () => {
    expect(isDrawing(pixels(CLEAR, [10, 10, 10, 255], [240, 240, 240, 255]))).toBe(false);
  });

  it('no for a picture with nothing see-through (a photo would become a plain block)', () => {
    expect(isDrawing(pixels([0, 0, 0, 255], [0, 0, 0, 255]))).toBe(false);
  });
});
