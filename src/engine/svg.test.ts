import { describe, expect, it } from 'vitest';
import { MAX_SVG_BYTES, sanitiseSvg } from './svg';

const wrap = (inner: string, attrs = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"${attrs}>${inner}</svg>`;

const reasons = (text: string): string[] => {
  const result = sanitiseSvg(text);
  return result.ok ? [] : result.error;
};

describe('sanitiseSvg', () => {
  it('keeps a plain drawing and returns it trimmed', () => {
    const svg = wrap('<path d="M3 3h18v18H3z" fill="#000"/><circle cx="12" cy="12" r="4"/>');
    expect(sanitiseSvg(`  \n${svg}\n `)).toEqual({ ok: true, value: svg });
  });

  it('drops the XML prolog and comments (harmless, but not needed)', () => {
    const result = sanitiseSvg(
      `<?xml version="1.0" encoding="UTF-8"?><!-- made by hand -->${wrap('<g><path d="M0 0"/></g>')}`,
    );
    expect(result).toEqual({ ok: true, value: wrap('<g><path d="M0 0"/></g>') });
  });

  it('allows gradients and references to things inside the same picture', () => {
    const svg = wrap(
      '<defs><linearGradient id="a"><stop offset="0" stop-color="#fff"/></linearGradient></defs><rect width="5" height="5" fill="url(#a)"/><use href="#a"/>',
    );
    expect(sanitiseSvg(svg).ok).toBe(true);
  });

  it.each([
    ['a script', wrap('<script>alert(1)</script>'), /script/],
    ['an event attribute', wrap('<path d="M0 0" onclick="x()"/>'), /onclick/],
    ['an event attribute in capitals', wrap('<path d="M0 0" ONLOAD = "x()"/>'), /onload/i],
    ['an event attribute on the svg itself', wrap('<path d="M0 0"/>', ' onload="x()"'), /onload/],
    ['foreignObject', wrap('<foreignObject><div>hi</div></foreignObject>'), /foreignobject/i],
    ['an external link', wrap('<image href="https://evil.example/x.png"/>'), /(image|link|href)/i],
    ['a link on <use> to another file', wrap('<use xlink:href="other.svg#a"/>'), /link|href/i],
    ['a javascript: link', wrap('<a href="javascript:alert(1)"><path d="M0 0"/></a>'), /link|href|<a/i],
    ['an external url() in a fill', wrap('<rect fill="url(https://evil.example/a.svg#x)"/>'), /url/i],
    ['an external url() in a style', wrap('<rect style="fill:url(//evil/x)"/>'), /url|style/i],
    ['a <style> block', wrap('<style>@import url(https://evil/x.css);</style>'), /style/],
    [
      'an entity declaration',
      `<!DOCTYPE svg [<!ENTITY x SYSTEM "file:///c:/windows/win.ini">]>${wrap('')}`,
      /doctype|entity|DTD/i,
    ],
    ['a stylesheet instruction', `<?xml-stylesheet href="x.css"?>${wrap('')}`, /instruction|stylesheet/i],
    ['an iframe', wrap('<iframe src="x"/>'), /iframe/],
    ['an unknown tag', wrap('<blink>hi</blink>'), /blink/],
    ['a stray angle bracket', wrap('<path d="M0 0"/> < b'), /unfinished|stray|angle|tag/i],
  ])('refuses %s', (_name, svg, why) => {
    const found = reasons(svg);
    expect(found.length, svg).toBeGreaterThan(0);
    expect(found.join(' ')).toMatch(why);
  });

  it('refuses text that is not an SVG at all', () => {
    expect(reasons('hello')).toEqual(['This is not an SVG picture.']);
    expect(reasons('<html><body></body></html>').join(' ')).toMatch(/not an SVG/);
    expect(reasons('')).toEqual(['This is not an SVG picture.']);
  });

  it('refuses an SVG that is too big, with its size in the message', () => {
    const big = wrap(`<path d="M0 0${' L1 1'.repeat(MAX_SVG_BYTES / 4)}"/>`);
    expect(reasons(big)[0]).toMatch(/too big/);
  });

  it('names every problem it finds, once each', () => {
    const found = reasons(wrap('<script/><script/><path onclick="a" onmouseover="b"/>'));
    expect(found.filter((r) => /script/.test(r))).toHaveLength(1);
    expect(found.some((r) => /onclick/.test(r))).toBe(true);
    expect(found.some((r) => /onmouseover/.test(r))).toBe(true);
  });
});
