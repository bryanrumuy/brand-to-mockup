'use strict';

const fs = require('fs');
const path = require('path');

const SECTIONS_DIR = path.resolve(__dirname, '..', '..', 'sections');
const SAFE = /^[a-z0-9-]+$/;

function sectionPath(type, variant, ext) {
  if (!SAFE.test(type || '') || !SAFE.test(variant || '')) return null;
  return path.join(SECTIONS_DIR, type, `${variant}.${ext}`);
}

function sectionExists(type, variant) {
  const file = sectionPath(type, variant, 'js');
  return Boolean(file && fs.existsSync(file));
}

function loadSection(type, variant) {
  const file = sectionPath(type, variant, 'js');
  if (!file || !fs.existsSync(file)) throw new Error(`Unknown section ${type}/${variant}`);
  return require(file);
}

function sectionCss(type, variant) {
  const file = sectionPath(type, variant, 'css');
  return file && fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
}

/** Optional browser behaviour for a variant: sections/<type>/<variant>.client.js */
function sectionClientJs(type, variant) {
  const file = sectionPath(type, variant, 'client.js');
  return file && fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
}

function listVariants() {
  const out = {};
  for (const type of fs.readdirSync(SECTIONS_DIR)) {
    if (type.startsWith('_')) continue;
    const dir = path.join(SECTIONS_DIR, type);
    if (!fs.statSync(dir).isDirectory()) continue;
    out[type] = fs.readdirSync(dir).filter((f) => f.endsWith('.js') && !f.endsWith('.client.js')).map((f) => f.slice(0, -3));
  }
  return out;
}

module.exports = { SECTIONS_DIR, sectionExists, loadSection, sectionCss, sectionClientJs, listVariants };
