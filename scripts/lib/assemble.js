'use strict';

const fs = require('fs');
const path = require('path');
const { esc, rich, plain, flattenTokens, collectStrings } = require('./util');
const { loadSection, sectionCss, sectionClientJs, SECTIONS_DIR } = require('./sections');
const { ROOT } = require('./validate');

const DIST = path.join(ROOT, 'dist');

function copyFile(from, to) {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
}

function tokensCss(tokens) {
  const lines = flattenTokens(tokens).map(([name, value]) => `  ${name}: ${value};`);
  return `:root {\n${lines.join('\n')}\n}\n`;
}

function fontFaces(fonts, outDir) {
  return fonts.map((font) => {
    const file = path.basename(font.src);
    copyFile(path.join(ROOT, 'node_modules', font.src), path.join(outDir, 'assets', 'fonts', file));
    const format = file.endsWith('.woff2') ? 'woff2' : 'woff';
    return [
      '@font-face {',
      `  font-family: '${font.family}';`,
      `  src: url('fonts/${file}') format('${format}');`,
      `  font-weight: ${font.weight || 400};`,
      font.stretch ? `  font-stretch: ${font.stretch};` : '',
      `  font-style: ${font.style || 'normal'};`,
      '  font-display: swap;',
      '}',
    ].filter(Boolean).join('\n');
  }).join('\n');
}

function makeImageLookup(brief, outDir) {
  const srcDir = path.join(ROOT, 'brands', brief.slug, 'images');
  const used = [];
  const image = (key) => {
    const img = (brief.images || {})[key];
    if (!img) return null;
    const file = path.join(srcDir, img.file);
    if (!fs.existsSync(file)) return null;
    copyFile(file, path.join(outDir, 'images', img.file));
    used.push(img.file);
    return { src: `images/${img.file}`, alt: img.alt, width: img.width, height: img.height };
  };
  return { image, used };
}

function favicon(color) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect width="16" height="16" fill="${color}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function renderPage(brief, ctx) {
  const render = (section) => loadSection(section.type, section.variant).render(section.content || {}, ctx, section);
  const byType = (fn) => brief.sections.filter(fn).map(render).join('\n');
  const head = byType((s) => s.type === 'nav');
  const main = byType((s) => s.type !== 'nav' && s.type !== 'footer');
  const foot = byType((s) => s.type === 'footer');
  const body = `${head}\n<main id="main" tabindex="-1">\n${main}\n</main>\n${foot}`;

  return `<!doctype html>
<html lang="${esc(brief.meta.lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(brief.meta.title)}</title>
<meta name="description" content="${esc(brief.meta.description)}">
<meta name="theme-color" content="${esc(brief.tokens.color.bg)}">
<link rel="icon" href="${favicon(brief.tokens.color.accent)}">
<link rel="stylesheet" href="assets/site.css">
<script>document.documentElement.classList.add('js')</script>
<script src="assets/site.js" defer></script>
</head>
<body class="brand-${esc(brief.slug)}">
<a class="skip-link" href="#main">${esc(brief.ui.skipToContent)}</a>
${body}
</body>
</html>
`;
}

function decode(text) {
  return text
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

const squash = (s) => s.replace(/\s+/g, ' ').trim();
const NON_COPY = /^[\d\s.,:;/–—·()+\-§%$]*$/;

/** Every visible string and labelling attribute must come from the brief. */
function auditText(html, brief) {
  const corpus = squash(collectStrings(brief).map(plain).join('\n'));
  const cleaned = html
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<head>[\s\S]*?<\/head>/, ' ');
  const chunks = [];
  for (const m of cleaned.matchAll(/\b(?:alt|aria-label|placeholder|title)="([^"]*)"/g)) chunks.push(m[1]);
  for (const part of cleaned.replace(/<[^>]+>/g, '\u0000').split('\u0000')) chunks.push(part);
  const missing = [];
  for (const raw of chunks) {
    const text = squash(decode(raw));
    if (!text || NON_COPY.test(text)) continue;
    if (!corpus.includes(text)) missing.push(text);
  }
  return [...new Set(missing)];
}

/** Every var(--x) used must be declared somewhere (token or local re-point). */
function undefinedVars(css) {
  const declared = new Set([...css.matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1]));
  const used = new Set([...css.matchAll(/var\((--[a-z0-9-]+)/g)].map((m) => m[1]));
  return [...used].filter((v) => !declared.has(v)).sort();
}

function assemble(brief) {
  const outDir = path.join(DIST, brief.slug);
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(path.join(outDir, 'assets'), { recursive: true });

  const { image, used } = makeImageLookup(brief, outDir);
  const ctx = {
    brief,
    business: brief.business || {},
    ui: brief.ui,
    goal: brief.conversionGoal,
    image,
    esc,
    rich,
  };

  const html = renderPage(brief, ctx);
  const missing = auditText(html, brief);
  if (missing.length) {
    throw new Error(`Text audit failed — strings not found in the brief:\n  - ${missing.join('\n  - ')}`);
  }

  const seen = new Set();
  const css = [
    `/* ${brief.name} — generated from brands/${brief.slug}.json */`,
    tokensCss(brief.tokens),
    fontFaces(brief.fonts, outDir),
    fs.readFileSync(path.join(SECTIONS_DIR, '_base', 'base.css'), 'utf8'),
    ...brief.sections
      .filter((s) => { const k = `${s.type}/${s.variant}`; if (seen.has(k)) return false; seen.add(k); return true; })
      .map((s) => `/* ${s.type}/${s.variant} */\n${sectionCss(s.type, s.variant)}`),
  ].join('\n');

  const unknown = undefinedVars(css);
  if (unknown.length) {
    throw new Error(`CSS uses variables the brief does not define as tokens:\n  - ${unknown.join('\n  - ')}`);
  }

  fs.writeFileSync(path.join(outDir, 'index.html'), html);
  fs.writeFileSync(path.join(outDir, 'assets', 'site.css'), css);
  const sectionKeys = [...seen].map((key) => key.split('/'));
  // Shared browser libraries a section asks for (e.g. _base/slatekit.js), once each, before section scripts.
  const deps = [...new Set(sectionKeys.flatMap(([type, variant]) => loadSection(type, variant).clientDeps || []))];
  const js = [
    fs.readFileSync(path.join(SECTIONS_DIR, '_base', 'site.js'), 'utf8'),
    ...deps.map((dep) => fs.readFileSync(path.join(SECTIONS_DIR, dep), 'utf8')),
    ...sectionKeys.map(([type, variant]) => sectionClientJs(type, variant)).filter(Boolean),
  ].join('\n');
  fs.writeFileSync(path.join(outDir, 'assets', 'site.js'), js);

  return { outDir, images: used, sections: brief.sections.map((s) => `${s.type}/${s.variant}`) };
}

module.exports = { assemble, auditText, DIST };
