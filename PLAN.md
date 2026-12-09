# Plan — brand-to-mockup

One section library + one brand brief (JSON) = one homepage that looks made for that brand.

## Pipeline
1. **Brief** — `brands/<slug>.json`: design tokens, fonts, tone, conversion goal, section list with variants, all copy.
2. **Validate** — schema, required fields per variant, WCAG AA contrast of token pairs, banned phrases/emoji, hero-variant uniqueness across brands.
3. **Assemble** — tokens → CSS custom properties, sections rendered from `/sections/<type>/<variant>.js|.css`, fonts and images copied locally into `dist/<slug>/`.
4. **Text audit** — every visible string and every alt/aria/placeholder in the output must come from the brief (proves sections hold no copy).
5. **Screenshots** — Playwright at 1440 px and 390 px, timed.

## Visual direction per brand

| | Harrow Slate Roofing | Tamsin Row Dental | Lindqvist Amadi |
|---|---|---|---|
| Feel | Blunt, industrial, job-site signage | Calm, warm, editorial | Exact, modern, document-like |
| Type | Archivo at 62–70 % width, 800 weight, uppercase + IBM Plex Mono | Newsreader (soft optical serif, italics) + Hanken Grotesk | Geist (large, tight) + Geist Mono |
| Colour | Slate charcoal, chalk white, one survey-marker orange | Oat paper, cocoa ink, clay + moss; no clinic blue | Paper white, near-black, one redline red |
| Grid | Hard 12-col, heavy rules, square corners | Asymmetric, wide margins, soft arch | Strict text columns, index rows, hairlines |
| Signature | "The odd slate out": drawn slate coursing with one orange slate (the repair) | Arched window frame that crops the hero and recurs small | Redline edits (strike + insertion) in the headline |
| Hero variant | `billboard` | `arch-split` | `redline` |
| Conversion | Estimate (phone + form) | Booking (day/time preference) | Consultation (short matter form) |

Section variants (3 each, different layout structure):
- hero: `billboard` · `arch-split` · `redline`
- services: `ledger-grid` · `editorial-columns` · `index-list`
- proof: `steps-band` · `visit-timeline` · `clauses`
- contact: `phone-first` · `booking-slots` · `consult-letter`
- plus nav `bar`, pricing `range-table` / `fee-list`, faq `accordion`, footer `columns`

## Order of work
1. Harrow end-to-end → screenshots → **stop for approval**.
2. Tamsin, Lindqvist, index page.
3. Side-by-side comparison; change layouts where they read as one template.
4. QA at 1440 / 768 / 390 (overflow, clipped text, links, console).
5. Clean `npm run build`.
