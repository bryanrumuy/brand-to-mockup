# brand-to-mockup

One section library + a brand brief = a homepage that looks made for that brand.

**Live demo:** https://harrow-slate-roofing.vercel.app (Harrow Slate Roofing, a fictional company created for a design demo)

![Harrow Slate Roofing, desktop](dist/harrow-slate-roofing/screenshots/desktop.jpg)

## How it works

1. **Brief**: `brands/<slug>.json` holds the design tokens, fonts, tone, conversion goal, section variants and all copy.
2. **Validate**: schema, WCAG AA contrast of token pairs, banned phrases, and hero variants unique across brands.
3. **Assemble**: tokens become CSS custom properties; sections render from `sections/<type>/<variant>`.
4. **Review**: desktop and mobile screenshots with Playwright.

## Commands

```
npm install
npm run mockup -- harrow-slate-roofing   # one brand
npm run build                            # every brand
npm run serve                            # local preview
```

Output goes to `dist/<slug>/`, a static folder ready to deploy.

Design rules: [design-rules.md](design-rules.md)
