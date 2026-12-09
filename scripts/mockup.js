'use strict';

const fs = require('fs');
const path = require('path');
const { validate, listBriefs } = require('./lib/validate');
const { assemble, DIST } = require('./lib/assemble');
const { captureBrand } = require('./lib/screenshots');

function resolveSlug(input) {
  const slugs = listBriefs();
  if (!input) throw new Error(`Usage: npm run mockup -- <brand>\nBrands: ${slugs.join(', ')}`);
  if (slugs.includes(input)) return input;
  const matches = slugs.filter((s) => s.startsWith(input));
  if (matches.length === 1) return matches[0];
  throw new Error(`Unknown brand "${input}". Brands: ${slugs.join(', ')}`);
}

const seconds = (ms) => `${(ms / 1000).toFixed(2)} s`;

/** Validate → assemble → screenshot one brand, timing each step. */
async function mockup(input, { log = console.log } = {}) {
  const slug = resolveSlug(input);
  const t0 = performance.now();

  const { brief, errors } = validate(slug);
  if (errors.length) throw new Error(`Brief ${slug} failed validation:\n  - ${errors.join('\n  - ')}`);
  const t1 = performance.now();

  const result = assemble(brief);
  const t2 = performance.now();

  const shots = await captureBrand(slug);
  const t3 = performance.now();
  if (shots.errors.length) throw new Error(`Console errors on ${slug}:\n  - ${shots.errors.join('\n  - ')}`);

  const timing = {
    validateMs: Math.round(t1 - t0),
    assembleMs: Math.round(t2 - t1),
    screenshotsMs: Math.round(t3 - t2),
    totalMs: Math.round(t3 - t0),
  };
  const meta = {
    slug,
    name: brief.name,
    conversionGoal: brief.conversionGoal,
    sections: result.sections,
    images: result.images,
    screenshots: shots.files,
    timing,
    measuredAt: new Date().toISOString(),
  };
  fs.writeFileSync(path.join(DIST, slug, 'meta.json'), JSON.stringify(meta, null, 2));

  log(`${brief.name}`);
  log(`  validate     ${seconds(timing.validateMs)}`);
  log(`  assemble     ${seconds(timing.assembleMs)}  (${result.sections.length} sections, ${result.images.length} images)`);
  log(`  screenshots  ${seconds(timing.screenshotsMs)}  (1440 px + 390 px)`);
  log(`  total        ${seconds(timing.totalMs)}  → dist/${slug}/index.html`);
  return meta;
}

if (require.main === module) {
  mockup(process.argv[2]).catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}

module.exports = { mockup };
