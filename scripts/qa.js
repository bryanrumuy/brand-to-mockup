'use strict';

/**
 * QA pass over built pages at 1440 / 768 / 390:
 * horizontal overflow, text pushed off-screen or clipped, broken anchors and files,
 * console errors, external requests, mobile menu, demo form.
 * Usage: npm run qa [-- <brand>]   (defaults to every built brand + index)
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve } = require('./lib/server');
const { DIST } = require('./lib/assemble');

const WIDTHS = [1440, 768, 390];
const QA_DIR = path.join(__dirname, '..', 'qa');

function pages(filter) {
  const brands = fs.readdirSync(DIST, { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(DIST, d.name, 'index.html')))
    .map((d) => d.name)
    .filter((d) => d !== 'assets');
  const list = brands.map((slug) => ({ name: slug, url: `/${slug}/index.html`, hasMenu: true, hasForm: true }));
  if (fs.existsSync(path.join(DIST, 'index.html'))) list.push({ name: 'index', url: '/index.html', hasMenu: false, hasForm: false });
  return filter ? list.filter((p) => p.name.startsWith(filter)) : list;
}

async function layoutProblems(page) {
  return page.evaluate(() => {
    const out = [];
    const vw = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth > vw + 1) out.push(`horizontal scroll: page is ${document.documentElement.scrollWidth}px wide`);
    const isHidden = (el) => {
      for (let n = el; n && n !== document.body; n = n.parentElement) {
        const cs = getComputedStyle(n);
        if (cs.display === 'none' || cs.visibility === 'hidden' || n.hasAttribute('hidden') || n.getAttribute('aria-hidden') === 'true' && n.tagName === 'svg') return true;
        if (n.classList.contains('visually-hidden') || n.classList.contains('skip-link')) return true;
      }
      return false;
    };
    for (const el of document.body.querySelectorAll('*')) {
      const hasText = [...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
      if (!hasText || isHidden(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0) continue;
      const label = `${el.tagName.toLowerCase()}.${[...el.classList].join('.')} "${el.textContent.trim().slice(0, 40)}"`;
      if (r.right > vw + 1 || r.left < -1) out.push(`off-screen text: ${label}`);
      if (el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflowX !== 'visible') out.push(`clipped text: ${label}`);
      // Clipped by an overflow:hidden ancestor
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const cs = getComputedStyle(p);
        if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
        const pr = p.getBoundingClientRect();
        if (r.right > pr.right + 1 || r.left < pr.left - 1) out.push(`clipped by ${p.tagName.toLowerCase()}.${[...p.classList].join('.')}: ${label}`);
        break;
      }
    }
    return out;
  });
}

async function linkProblems(page, baseUrl) {
  const links = await page.evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')));
  const out = [];
  for (const href of new Set(links)) {
    if (href.startsWith('tel:') || href.startsWith('mailto:')) continue;
    if (href.startsWith('#')) {
      const ok = href === '#' ? false : await page.evaluate((id) => Boolean(document.getElementById(id)), href.slice(1));
      if (!ok) out.push(`broken anchor ${href}`);
      continue;
    }
    if (/^https?:\/\//.test(href)) continue; // external links are allowed as links, checked by hand
    const res = await page.request.get(new URL(href, baseUrl).href);
    if (res.status() !== 200) out.push(`broken link ${href} (${res.status()})`);
  }
  return out;
}

async function checkMenu(page) {
  const toggle = page.locator('[data-menu-toggle]');
  if (!(await toggle.isVisible())) return [];
  const out = [];
  await toggle.click();
  if ((await toggle.getAttribute('aria-expanded')) !== 'true') out.push('menu toggle did not set aria-expanded');
  if (!(await page.locator('#nav-panel').isVisible())) out.push('menu panel not visible after toggle');
  await page.keyboard.press('Escape');
  if (await page.locator('#nav-panel').isVisible()) out.push('menu did not close on Escape');
  return out;
}

async function checkForm(page) {
  const form = page.locator('form[data-demo-form]').first();
  if (!(await form.count())) return ['no demo form found'];
  for (const input of await form.locator('input[required], textarea[required]').all()) {
    const type = await input.getAttribute('type');
    if (type === 'radio') { await input.check({ force: true }); continue; }
    await input.fill(type === 'email' ? 'demo@example.com' : type === 'tel' ? '5550100' : 'Demo');
  }
  await form.locator('[type="submit"]').click();
  const shown = await form.locator('[data-form-result]').isVisible();
  return shown ? [] : ['demo form did not show its result message'];
}

async function run(filter) {
  fs.mkdirSync(QA_DIR, { recursive: true });
  const server = await serve(DIST);
  const browser = await chromium.launch();
  const report = [];
  try {
    for (const p of pages(filter)) {
      for (const width of WIDTHS) {
        const context = await browser.newContext({ viewport: { width, height: 900 } });
        const page = await context.newPage();
        const problems = [];
        page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') problems.push(`console ${m.type()}: ${m.text()}`); });
        page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
        page.on('request', (r) => { if (!r.url().startsWith(server.url) && !r.url().startsWith('data:')) problems.push(`external request: ${r.url()}`); });
        await page.goto(server.url + p.url, { waitUntil: 'networkidle' });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForFunction(() => !document.querySelector('[data-building]'), null, { timeout: 10000 });
        // Scroll like a visitor so scroll-triggered reveals run before the capture.
        await page.evaluate(async () => {
          for (let y = 0; y < document.body.scrollHeight; y += window.innerHeight / 2) {
            window.scrollTo({ top: y, behavior: 'instant' });
            await new Promise((r) => setTimeout(r, 60));
          }
          window.scrollTo({ top: 0, behavior: 'instant' });
        });
        await page.waitForTimeout(700);
        const hidden = await page.evaluate(() => [...document.querySelectorAll('[data-reveal]')].filter((el) => getComputedStyle(el).opacity !== '1').length);
        if (hidden) problems.push(`${hidden} reveal elements still hidden after scrolling`);
        problems.push(...await layoutProblems(page));
        problems.push(...await linkProblems(page, server.url + p.url));
        await page.screenshot({ path: path.join(QA_DIR, `${p.name}-${width}.jpg`), fullPage: true, type: 'jpeg', quality: 70 });
        if (p.hasMenu) problems.push(...await checkMenu(page));
        if (p.hasForm) problems.push(...await checkForm(page));
        report.push({ page: p.name, width, problems: [...new Set(problems)] });
        await context.close();
      }
    }
  } finally {
    await browser.close();
    await server.close();
  }
  let failed = 0;
  for (const r of report) {
    const status = r.problems.length ? 'FAIL' : 'ok  ';
    console.log(`${status} ${r.page} @ ${r.width}`);
    r.problems.forEach((msg) => console.log(`       - ${msg}`));
    if (r.problems.length) failed += 1;
  }
  console.log(failed ? `\n${failed} checks failed. Screenshots in qa/.` : '\nAll pages pass. Screenshots in qa/.');
  return failed;
}

if (require.main === module) {
  run(process.argv[2]).then((failed) => process.exit(failed ? 1 : 0)).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
