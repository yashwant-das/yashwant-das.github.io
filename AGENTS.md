# AGENTS.md

Guidance for AI agents working in this repo. See `PRODUCT.md` for audience and tone, and `DESIGN.md` for the full visual system.

## How it works

- `data/content.json` holds every personal fact, including the hero diagram's text. `data/schema.json` describes it and `src/types.ts` mirrors that schema; keep all three in step.
- `vite.config.ts` renders the content into `index.html` at build time using `src/render.ts`. Escape every data value with `escapeHtml`. `src/diagram.ts` draws the hero diagram.
- `src/icons.ts` resolves `logo` names to inline SVG, checking `src/icons/<name>.svg` first, then Simple Icons. It runs at build time only, so never import it in browser code.
- Browser code is `src/main.ts` (phone menu, active nav link) and `src/theme.ts` (theme switch).
- `css/style.css` holds the colour tokens, layout and components.

## Commands

```bash
npm run dev        # local dev server
npm run validate   # run before finishing: build + lint + tests
npm run format     # Prettier
```

`npm run build` type-checks, validates the content (schema, unique toolbox names, valid groups), then builds.

## Content rules

- The focus is **agentic QA engineering**: evaluating agents, RAG apps and models, and using agents to test. AI work leads every list (diagram, projects, stack).
- AI evaluation is personal-project and course work. Never word it as client work or tie it to the company and client logos.
- Every number (such as "18 of 19") must come from the resume, a repository or a model card.
- This is a personal site, not a resume. Don't add job timelines, dates, education or certifications.
- No email or phone number anywhere. People reach out on LinkedIn, the primary button in the hero and the closing.
- Project `stack` entries must be toolbox item names; the build checks this.
- **Companies and clients:** one list, the best-known names first. Twelve logos fill the grid's rows, and the menu just says Clients.

## Design rules

The base is delta.dev's page: its greys, type, line heights and spacing were measured in both themes, and the tokens in `css/style.css` hold those exact values. The blue highlight is zed.dev's. Change them only when asked. The content, diagram and icons are our own; never use Delta's logo, artwork or image files.

- **Layout:** a 1200px page inside a hatched frame: a sidebar (one fifth) that stays in view, then one column of sections with a 16px hatched strip either side. Below 1024px the sidebar becomes a 56px bar across the top, with the links and theme switch behind a menu button. There the frame's top strip is a plain, fixed `.cap` and the bottom one isn't fixed, since iPhone Safari floats its bars over the page. Order: hero with the diagram, Selected work, Fine-tuned models, Companies and clients, Stack, Writing, Get in touch, footer.
- **Lines, not cards:** 1px `--line` rules divide everything, and a hatched band separates sections. No shadows, and corners of 2px at most.
- **Type:** IBM Plex Serif for headings, iA Writer Quattro for text and buttons (italic for asides), and Lilex for the menu, figures and small print. Weight 400 throughout. Set every `font-size` from the `--text-*` tokens, and spacing from the `--space-*` tokens where a step fits.
- **Colour:** the blue `--accent` is for the primary button and the current nav item, and the brighter `--brand` for the diagram's tests and core, and the current result's bar. Green (`--success`) is only for passes and a model's gain, red (`--fail`) only for a real bug, and amber (`--repair`) only for a broken test. The bar across the top is a test run in the same colours: 35% tests, 60% passes, 5% bug.
- **Diagram:** drawn as SVG by `src/diagram.ts`, once wide and once for phones, with the same facts as lists for screen readers. Boxes are sized from their longest text, and it is built for four sources, three steps and five checks. Circles are what gets tested, squares are tests (from Generate on: blue, then green for a pass or amber if the test is broken) and triangles are real bugs; keep one meaning per shape and colour. Only broken tests go back for repair, never real failures. Sources and checks both connect to Evaluate, and the markers flow unless reduced motion is on.
- **Themes:** light, dark or system, with system the default. Both must be equally polished. Use the colour tokens, never raw colours.
- **Logos:** single-colour `currentColor` SVGs, cropped tight to their artwork and all set to one height. A profile's logo is named after its label in lower case without spaces (`Hugging Face` → `huggingface`), and also leads the buttons to that profile. Buttons on cards end in the arrow instead.
- **Generated images:** after changing the name, role, location, headline, statement or portrait, run `node scripts/og-image.mjs`. After changing `public/favicon.svg`, run `node scripts/favicons.mjs`, since Safari ignores SVG favicons. `MARK` in `src/render.ts` is the detailed version beside the name.
- **Accessibility:** keep the skip link, one `h1`, visible focus rings in both themes, 44px touch areas below 1024px (buttons keep Delta's size and take taps from around them), support for `prefers-reduced-motion`, and a page that works without JavaScript. Don't rely on colour alone to convey meaning.

## Before you finish

Run `npm run validate`. The tests check that content renders from the JSON, the diagram's text and fit, the menu, the theme switch, that there is no email, touch targets, axe in both themes, and that nothing overflows from a 320px phone to a wide desktop.

Work on a branch, and keep changes scoped.
