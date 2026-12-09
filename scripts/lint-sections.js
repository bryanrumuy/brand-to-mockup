'use strict';

/**
 * Section CSS may only style with tokens. Flags colour literals, literal font
 * families, literal radii/shadows and px values outside media queries.
 */
const fs = require('fs');
const path = require('path');
const { SECTIONS_DIR } = require('./lib/sections');

const RULES = [
  { name: 'colour literal', rx: /#[0-9a-f]{3,8}\b|\b(?:rgb|rgba|hsl|hsla|oklch|lab)\(/i },
  { name: 'named colour', rx: /:\s*[^;]*\b(?:white|black|red|blue|green|gray|grey|orange|navy|gold)\b/i },
  { name: 'literal font family', rx: /font-family\s*:(?!\s*(?:var\(|inherit))/i },
  { name: 'literal radius', rx: /border-radius\s*:(?!\s*var\()/i },
  { name: 'shadow', rx: /box-shadow\s*:(?!\s*none)/i },
  { name: 'px outside media query', rx: /\b(?!1px\b)\d*\.?\d+px\b/ },
];

function cssFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return cssFiles(full);
    return entry.name.endsWith('.css') ? [full] : [];
  });
}

function lint() {
  const problems = [];
  for (const file of cssFiles(SECTIONS_DIR)) {
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
    lines.forEach((line, i) => {
      if (/^\s*@media/.test(line) || /^\s*\/\*/.test(line)) return;
      // Token names like --brand-slate-blue are fine; only literal values count.
      const bare = line.replace(/var\(--[a-z0-9-]+/gi, 'var(');
      for (const rule of RULES) {
        if (rule.rx.test(bare)) problems.push(`${path.relative(process.cwd(), file)}:${i + 1}  ${rule.name}: ${line.trim()}`);
      }
    });
  }
  return problems;
}

if (require.main === module) {
  const problems = lint();
  if (problems.length) {
    console.error(`Section CSS must use tokens only:\n${problems.join('\n')}`);
    process.exit(1);
  }
  console.log('Section CSS: tokens only — OK');
}

module.exports = { lint };
