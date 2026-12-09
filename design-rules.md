# Design rules

These rules apply to every section in `/sections` and every brief in `/brands`. The validator (`scripts/lib/validate.js`) and the section linter (`scripts/lint-sections.js`) enforce the ones marked **[auto]**.

## Avoid
- Gradient heroes, blobs, glassmorphism.
- Three identical icon cards in a row.
- Everything centered.
- Emoji **[auto]**.
- Shadows and rounded corners on every element. Radius and shadow come from tokens; most brands use none.
- Lorem ipsum **[auto]**.
- Cliché copy: "Elevate", "Unlock", "Your trusted partner", "world-class", "cutting-edge", "seamless", "one-stop" **[auto]**.
- Testimonials, client logos, invented statistics. Proof comes from process, terms and commitments the business can put in writing.

## Required
- Clear typographic hierarchy and a consistent spacing scale. Sizes and spacing come only from tokens **[auto: no colour, font or px literals in section CSS outside media queries]**.
- Every brand has one signature visual element (see PLAN.md).
- Mobile is redesigned, not just stacked: navigation, hero composition, lists and the conversion path change at small widths.
- Hover, focus-visible and the mobile menu work with mouse, keyboard and touch. Motion is short and optional; everything respects `prefers-reduced-motion`.
- WCAG AA contrast: 4.5:1 for text pairs, 3:1 for focus rings and form borders **[auto]**.
- Forms are demos: they never send data, and say so before and after submit.
- No copy inside sections. All visible text, alt text and ARIA labels come from the brief **[auto: text audit after assembly]**.
- One hero variant per brand **[auto]**.
- `/dist` is self-contained: relative paths, local fonts and images, no API keys, no external requests.

## Images
No stock or scraped photos. Prompts live in `image-prompts.md`; generated files go in `brands/<slug>/images/`. Every layout must look finished with no images present — image slots fall back to drawn, on-brand elements.
