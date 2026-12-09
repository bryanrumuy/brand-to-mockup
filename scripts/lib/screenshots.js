'use strict';

const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { serve } = require('./server');
const { DIST } = require('./assemble');

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900, deviceScaleFactor: 1 },
  { name: 'mobile', width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
];

/** Full-page screenshots of dist/<slug>/index.html at 1440 and 390 px. */
async function captureBrand(slug) {
  const server = await serve(DIST);
  const browser = await chromium.launch();
  const outDir = path.join(DIST, slug, 'screenshots');
  fs.mkdirSync(outDir, { recursive: true });
  const errors = [];
  const files = {};
  try {
    for (const vp of VIEWPORTS) {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: vp.deviceScaleFactor,
        isMobile: Boolean(vp.isMobile),
        hasTouch: Boolean(vp.hasTouch),
        reducedMotion: 'reduce',
      });
      const page = await context.newPage();
      page.on('console', (msg) => { if (msg.type() === 'error') errors.push(`[${vp.name}] ${msg.text()}`); });
      page.on('pageerror', (err) => errors.push(`[${vp.name}] ${err.message}`));
      await page.goto(`${server.url}/${slug}/index.html`, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      // Sections drawn in the browser mark themselves [data-building] until done.
      await page.waitForFunction(() => !document.querySelector('[data-building]'), null, { timeout: 10000 });
      // Full-page captures would paint fixed bars mid-page; pin them to the page end instead.
      await page.addStyleTag({ content: 'body{position:relative}[data-pin-bottom]{position:absolute!important}' });
      const file = path.join(outDir, `${vp.name}.jpg`);
      await page.screenshot({ path: file, fullPage: true, type: 'jpeg', quality: 82 });
      files[vp.name] = `screenshots/${vp.name}.jpg`;
      await context.close();
    }
  } finally {
    await browser.close();
    await server.close();
  }
  return { files, errors };
}

module.exports = { captureBrand, VIEWPORTS };
