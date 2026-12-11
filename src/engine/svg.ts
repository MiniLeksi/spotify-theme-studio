// Cleaning an SVG picture before it can go into Spotify (I-007 U-03, ADR-0001: a picture must never be able to run code or
// reach out to the internet). It is a checker, not a repair tool: a picture with anything unsafe in it is refused with a
// plain list of what was wrong, and a picture that passes is returned unchanged apart from its prolog and comments.
// It uses an allow-list of drawing tags and refuses everything else. Pure text in, text out: no DOM needed.

import { err, ok, type Result } from './result';

/** The biggest SVG accepted (a drawing for a small icon is a few KB; this is generous). */
export const MAX_SVG_BYTES = 200_000;

/** Tags that only draw. Anything else (script, style, foreignObject, image, a, text …) is refused. */
const ALLOWED_TAGS = new Set([
  'svg',
  'g',
  'path',
  'circle',
  'ellipse',
  'rect',
  'line',
  'polyline',
  'polygon',
  'defs',
  'lineargradient',
  'radialgradient',
  'stop',
  'clippath',
  'mask',
  'symbol',
  'use',
  'title',
  'desc',
]);

/** One whole tag, with quoted attribute values that may contain `>`. */
const TAG = /<\/?[a-zA-Z][^\s>/]*(?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?)*\s*\/?>/g;
const ATTRIBUTE = /([^\s=>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;

/** True for `url(#id)` only: a reference to something inside the same picture. */
function onlyLocalUrls(value: string): boolean {
  const urls = value.matchAll(/url\(\s*([^)]*)\)/gi);
  for (const [, target = ''] of urls) {
    if (!/^["']?#[\w.-]+["']?$/.test(target.trim())) return false;
  }
  return true;
}

/**
 * Checks an SVG's text. `ok` carries the text to use (trimmed, without the XML prolog and comments); the error carries every
 * problem in plain words.
 *
 * @example
 * sanitiseSvg('<svg viewBox="0 0 24 24"><path d="M3 3h18v18H3z"/></svg>'); // { ok: true, value: '<svg …>' }
 * sanitiseSvg('<svg><script>alert(1)</script></svg>'); // { ok: false, error: ['It contains a <script>, which is not allowed.'] }
 */
export function sanitiseSvg(text: string): Result<string, string[]> {
  if (text.length > MAX_SVG_BYTES) {
    return err([
      `This picture is too big (${String(Math.round(text.length / 1000))} KB; the limit is ${String(MAX_SVG_BYTES / 1000)} KB).`,
    ]);
  }
  const problems = new Set<string>();
  let body = text.trim();
  if (/<!doctype|<!entity/i.test(body)) {
    problems.add('It contains a DTD or entity declaration (<!DOCTYPE or <!ENTITY), which is not allowed.');
  }
  // Only a plain XML prolog is dropped; any other processing instruction (an XML stylesheet, for one) is refused.
  body = body
    .replace(/^<\?xml\s[^>]*\?>/i, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .trim();
  if (/<\?/.test(body))
    problems.add('It contains a processing instruction (<?…?>, such as a stylesheet), which is not allowed.');
  if (!/^<svg[\s>]/i.test(body) || !/<\/svg>\s*$|\/>\s*$/i.test(body)) {
    return err(problems.size > 0 ? [...problems] : ['This is not an SVG picture.']);
  }

  for (const match of body.matchAll(TAG)) {
    const tag = match[0];
    const name = /^<\/?([^\s>/]+)/.exec(tag)?.[1]?.toLowerCase() ?? '';
    if (!ALLOWED_TAGS.has(name)) {
      problems.add(`It contains <${name}>, which is not allowed (only plain drawing shapes are).`);
      continue;
    }
    if (tag.startsWith('</')) continue;
    for (const attribute of tag.slice(1 + name.length).matchAll(ATTRIBUTE)) {
      const key = (attribute[1] ?? '').toLowerCase();
      const value = attribute[2] ?? attribute[3] ?? attribute[4] ?? '';
      if (key.startsWith('on')) problems.add(`It has an action attribute (${key}), which is not allowed.`);
      else if (key === 'href' || key === 'xlink:href') {
        if (!value.trim().startsWith('#'))
          problems.add('It links to something outside the picture (a link or file), which is not allowed.');
      } else if (key === 'src') problems.add('It loads a file (src), which is not allowed.');
      if (/javascript:|expression\(/i.test(value))
        problems.add('It contains a script address (javascript:), which is not allowed.');
      if (/url\(/i.test(value) && !onlyLocalUrls(value)) {
        problems.add('It uses a url() that points outside the picture, which is not allowed.');
      }
      if (key === 'style' && /@import|url\(/i.test(value) && !onlyLocalUrls(value)) {
        problems.add('Its style refers to something outside the picture, which is not allowed.');
      }
    }
  }
  // Whatever is left after taking the tags away must not hold a "<": that would be a tag the checker could not read.
  if (body.replace(TAG, '').includes('<')) {
    problems.add('It has an unfinished or stray tag (a "<" that is not part of a normal tag).');
  }
  return problems.size > 0 ? err([...problems]) : ok(body);
}
