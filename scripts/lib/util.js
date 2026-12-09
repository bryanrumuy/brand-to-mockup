'use strict';

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ESCAPES[ch]);
}

/**
 * Minimal inline markup for brief copy, applied after escaping:
 *   *text*   -> <em>      ~~text~~ -> <del>      ++text++ -> <ins>      \n -> <br>
 */
function rich(value) {
  return esc(value)
    .replace(/~~(.+?)~~/g, '<del>$1</del>')
    .replace(/\+\+(.+?)\+\+/g, '<ins>$1</ins>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/\n/g, '<br>');
}

/** The same string with markup markers removed, as a reader would see it. */
function plain(value) {
  return String(value ?? '')
    .replace(/~~(.+?)~~/g, '$1')
    .replace(/\+\+(.+?)\+\+/g, '$1')
    .replace(/\*(.+?)\*/g, '$1');
}

function kebab(key) {
  return String(key).replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/_/g, '-').toLowerCase();
}

/** { color: { inkMuted: '#..' } } -> [['--color-ink-muted', '#..']] */
function flattenTokens(tokens, prefix = '-') {
  const out = [];
  for (const [key, value] of Object.entries(tokens)) {
    const name = `${prefix}-${kebab(key)}`;
    if (value && typeof value === 'object') out.push(...flattenTokens(value, name));
    else out.push([name, String(value)]);
  }
  return out;
}

/** Collect every string value in an object tree. */
function collectStrings(node, out = []) {
  if (typeof node === 'string') out.push(node);
  else if (Array.isArray(node)) node.forEach((n) => collectStrings(n, out));
  else if (node && typeof node === 'object') Object.values(node).forEach((n) => collectStrings(n, out));
  return out;
}

function get(obj, path) {
  return path.split('.').reduce((acc, key) => (acc == null ? undefined : acc[key]), obj);
}

/** Small deterministic PRNG so drawn patterns are identical on every build. */
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

module.exports = { esc, rich, plain, kebab, flattenTokens, collectStrings, get, seeded };
