'use strict';

const fs = require('fs');
const path = require('path');
const { ratio, parseHex } = require('./contrast');
const { collectStrings, get, plain } = require('./util');
const { loadSection, sectionExists } = require('./sections');

const ROOT = path.resolve(__dirname, '..', '..');

const GOALS = ['booking', 'estimate', 'consultation'];
const REQUIRED_TYPES = ['nav', 'hero', 'services', 'proof', 'contact', 'footer'];
const REQUIRED_COLORS = [
  'bg', 'surface', 'ink', 'inkMuted', 'line', 'lineStrong', 'field',
  'accent', 'accentHover', 'onAccent', 'accentText',
  'inverseBg', 'inverseInk', 'inverseMuted', 'inverseLine', 'inverseAccentText', 'focus', 'inverseFocus',
];
const REQUIRED_TOKEN_GROUPS = ['color', 'font', 'type', 'leading', 'weight', 'tracking', 'case', 'stretch', 'space', 'radius', 'line', 'layout', 'motion'];

// [foreground, background, minimum ratio, what it covers]
const CONTRAST_PAIRS = [
  ['ink', 'bg', 4.5, 'body text'],
  ['inkMuted', 'bg', 4.5, 'secondary text'],
  ['ink', 'surface', 4.5, 'text on surface'],
  ['inkMuted', 'surface', 4.5, 'secondary text on surface'],
  ['accentText', 'bg', 4.5, 'accent-coloured text'],
  ['onAccent', 'accent', 4.5, 'button label'],
  ['onAccent', 'accentHover', 4.5, 'button label on hover'],
  ['inverseInk', 'inverseBg', 4.5, 'text on inverse sections'],
  ['inverseMuted', 'inverseBg', 4.5, 'secondary text on inverse sections'],
  ['inverseAccentText', 'inverseBg', 4.5, 'accent text on inverse sections'],
  ['ink', 'field', 4.5, 'form input text'],
  ['lineStrong', 'bg', 3, 'form field border'],
  ['focus', 'bg', 3, 'focus ring'],
  ['inverseFocus', 'inverseBg', 3, 'focus ring on inverse sections'],
];

const BANNED = [
  /\belevat(e|es|ed|ing)\b/i, /\bunlock(s|ed|ing)?\b/i, /trusted partner/i, /\blorem\b/i, /\bipsum\b/i,
  /world[- ]class/i, /cutting[- ]edge/i, /\bseamless(ly)?\b/i, /one[- ]stop/i, /\btestimonial/i,
  /game[- ]chang/i, /next[- ]level/i, /\bsynerg/i,
];
// Pictographs except the typographic ©, ® and ™.
const EMOJI = /(?![©®™])\p{Extended_Pictographic}/u;

function listBriefs() {
  const dir = path.join(ROOT, 'brands');
  return fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, ''));
}

function readBrief(slug) {
  const file = path.join(ROOT, 'brands', `${slug}.json`);
  if (!fs.existsSync(file)) throw new Error(`Brief not found: brands/${slug}.json`);
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    throw new Error(`brands/${slug}.json is not valid JSON: ${err.message}`);
  }
}

function validateBrief(brief, slug) {
  const errors = [];
  const need = (cond, msg) => { if (!cond) errors.push(msg); };

  need(brief.slug === slug, `slug must be "${slug}" (matches file name)`);
  need(typeof brief.name === 'string' && brief.name.trim(), 'name is required');
  need(GOALS.includes(brief.conversionGoal), `conversionGoal must be one of ${GOALS.join(', ')}`);
  need(brief.tone && Array.isArray(brief.tone.keywords) && brief.tone.voice, 'tone.keywords[] and tone.voice are required');
  need(brief.meta && brief.meta.title && brief.meta.description && brief.meta.lang, 'meta.title, meta.description, meta.lang are required');
  need(brief.ui && typeof brief.ui === 'object', 'ui strings are required');

  // Tokens
  const tokens = brief.tokens || {};
  for (const group of REQUIRED_TOKEN_GROUPS) need(tokens[group], `tokens.${group} is required`);
  const colors = tokens.color || {};
  for (const key of REQUIRED_COLORS) {
    need(parseHex(colors[key]), `tokens.color.${key} must be a hex colour`);
  }
  for (const [fg, bg, min, label] of CONTRAST_PAIRS) {
    const r = ratio(colors[fg], colors[bg]);
    if (r !== null && r < min) {
      errors.push(`contrast ${fg} on ${bg} (${label}) is ${r.toFixed(2)}:1, needs ${min}:1`);
    }
  }

  // Fonts must be local files
  need(Array.isArray(brief.fonts) && brief.fonts.length, 'fonts[] is required');
  for (const font of brief.fonts || []) {
    need(font.family && font.src, 'each font needs family and src');
    if (font.src && !fs.existsSync(path.join(ROOT, 'node_modules', font.src))) {
      errors.push(`font file not found: node_modules/${font.src}`);
    }
  }

  // Sections
  const sections = Array.isArray(brief.sections) ? brief.sections : [];
  need(sections.length, 'sections[] is required');
  const types = sections.map((s) => s.type);
  // A draft brief ("draft": true) is a page still being built section by section: it may
  // skip required sections, but a full build refuses drafts.
  if (!brief.draft) {
    for (const t of REQUIRED_TYPES) need(types.includes(t), `missing required section: ${t}`);
    need(types.includes('pricing') || types.includes('faq'), 'needs a pricing or faq section');
  }
  const ids = new Set();
  for (const [i, s] of sections.entries()) {
    const where = `sections[${i}] (${s.type}/${s.variant})`;
    if (!sectionExists(s.type, s.variant)) {
      errors.push(`${where}: no such section variant in /sections`);
      continue;
    }
    if (s.id) {
      need(!ids.has(s.id), `${where}: duplicate id "${s.id}"`);
      ids.add(s.id);
    }
    const mod = loadSection(s.type, s.variant);
    for (const field of mod.fields || []) {
      const v = get(s.content || {}, field);
      need(v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length), `${where}: content.${field} is required`);
    }
  }

  // Images: declared slots need a file name and alt text
  for (const [key, img] of Object.entries(brief.images || {})) {
    need(img.file && img.alt && img.width && img.height, `images.${key} needs file, alt, width, height`);
  }

  // Copy rules
  const copy = collectStrings({ sections: brief.sections, ui: brief.ui, business: brief.business, meta: brief.meta, images: brief.images });
  for (const text of copy) {
    for (const rx of BANNED) if (rx.test(text)) errors.push(`banned phrase ${rx} in: "${plain(text).slice(0, 80)}"`);
    if (EMOJI.test(text)) errors.push(`emoji in: "${text.slice(0, 80)}"`);
  }

  return errors;
}

/** Cross-brand rule: one hero variant belongs to one brand. */
function validateHeroUniqueness(slugs) {
  const owners = {};
  const errors = [];
  for (const slug of slugs) {
    let brief;
    try { brief = readBrief(slug); } catch { continue; }
    const hero = (brief.sections || []).find((s) => s.type === 'hero');
    if (!hero) continue;
    if (owners[hero.variant]) errors.push(`hero variant "${hero.variant}" used by both ${owners[hero.variant]} and ${slug}`);
    else owners[hero.variant] = slug;
  }
  return errors;
}

function validate(slug) {
  const brief = readBrief(slug);
  const errors = [...validateBrief(brief, slug), ...validateHeroUniqueness(listBriefs())];
  return { brief, errors };
}

module.exports = { validate, readBrief, listBriefs, ROOT };
