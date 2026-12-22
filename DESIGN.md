---
name: Yashwant Das
description: Ruled sections in a hatched frame beside a fixed sidebar, built on delta.dev's measurements, led by a diagram of the agentic QA loop.
colors:
  canvas: '#fbf8f8'
  hatch: '#f3eeed'
  panel: '#fafcfd'
  subtle: '#f3f5f7'
  selected: '#d8dbdd'
  line: '#ced1d3'
  line-soft: '#d8dbdd'
  ink: '#212427'
  muted: '#585b5e'
  accent: '#ba3822'
  on-accent: '#fafcfd'
  brand: '#d5442c'
  focus: '#ba3822'
  button-text: '#9c311f'
  button-line: '#ced1d3'
  small-text: '#3f4345'
  token: '#ffe2db'
  well-top: '#fafcfd'
  well-end: '#f3f5f7'
  well-frame: '#fafcfd'
  well-box: '#fafcfd'
  well-core: '#f3f5f7'
  node: '#fafcfd'
  success: '#168c28'
  block: '#2b2e31'
  blue: '#5171d7'
  canvas-dark: '#060709'
  hatch-dark: '#101214'
  panel-dark: '#101315'
  subtle-dark: '#0c0f11'
  selected-dark: '#212427'
  line-dark: '#222528'
  line-soft-dark: '#202325'
  ink-dark: '#dde0e2'
  muted-dark: '#a2a6a9'
  focus-dark: '#f5725b'
  button-text-dark: '#ffe2db'
  small-text-dark: '#dde0e2'
  well-top-dark: '#0c0f11'
  well-end-dark: '#070a0c'
  well-frame-dark: '#0c0f11'
  well-box-dark: '#0f1214'
  well-core-dark: '#070a0c'
  node-dark: '#060709'
  success-dark: '#7bd979'
typography:
  display:
    fontFamily: "'IBM Plex Serif', ui-serif, Georgia, serif"
    fontSize: 44.8px
    fontWeight: 400
    lineHeight: 1.25
    letterSpacing: -0.025em
  title:
    fontFamily: "'IBM Plex Serif', ui-serif, Georgia, serif"
    fontSize: 22px
    fontWeight: 400
    lineHeight: 1.5
  heading:
    fontFamily: "'IBM Plex Serif', ui-serif, Georgia, serif"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 28px
  lead:
    fontFamily: "'iA Writer Quattro', ui-sans-serif, sans-serif"
    fontSize: 16px
    lineHeight: 26px
  body:
    fontFamily: "'iA Writer Quattro', ui-sans-serif, sans-serif"
    fontSize: 14px
    lineHeight: 1.625
  button:
    fontFamily: "'iA Writer Quattro', ui-sans-serif, sans-serif"
    fontSize: 12.5px
    lineHeight: 1.5
  label:
    fontFamily: "'Lilex', ui-monospace, monospace"
    fontSize: 12px
    lineHeight: 16px
  nav:
    fontFamily: "'Lilex', ui-monospace, monospace"
    fontSize: 11px
    lineHeight: 16px
rounded:
  sm: 2px
---

# Design System: Yashwant Das

The tokens in `css/style.css` are the source of truth. Their base is delta.dev's page, measured at 1440px and 390px in both themes. The earlier Figma file "Portfolio redesign" shows a previous version.

## Colours

- **Canvas, hatch:** the frame, the strips beside the sections and the bands between them.
- **Panel, subtle, selected:** sections and sidebar, hover fills, and the pressed theme button.
- **Line, line-soft:** borders, then the finer rules in the hero and sidebar.
- **Ink, muted:** headings and labels, then secondary text.
- **Accent, brand:** brick for the primary button and current nav item; the brighter brand red for the diagram and the current result's bar.
- **Success:** ticks beside a result, never text.
- **Block, blue:** the colour rail only.

## Layout

| Part                  | Desktop (1024px up)                      | Phone                |
| --------------------- | ---------------------------------------- | -------------------- |
| Frame                 | 16px hatched, top and bottom             | 16px on every side   |
| Page                  | 1200px: sidebar 1 part, sections 4 parts | full width           |
| Sidebar               | full height                              | 56px bar with a menu |
| Colour rail           | 6px, stays in view                       | 6px, under the bar   |
| Section padding       | 32px sides                               | 16px sides           |
| Hero                  | 48px top and bottom                      | 24px                 |
| Band between sections | 16px                                     | 16px                 |

Layouts inside the sections follow their own width: two-column cards and four-column cells from 640px, and the wide diagram from 780px.

## Components

- **Buttons:** 30px high, or 24px inside a card, with 2px corners and a darker inner bottom edge. A ↗ marks links that leave the site.
- **Sidebar menu:** nodes on a branch, the current one ringed in red with its label on brick. Decorative branches run on below it.
- **Theme switch:** light, dark, system; the pressed one has a grey fill and a red icon.
- **Diagram:** a 1000 x 390 drawing. What gets tested feeds a hatched evaluation at the centre of the QA loop; tests come in as squares, failures go back along a red line, results leave as green ticks, and the checks hang below.
- **Project card:** a title saying what it does, one sentence, one result beside a tick, the stack, and a link.
- **Model card:** model name, one sentence, the headline figure, and a bar per measure, with the current result in red.

## Don'ts

- No shadows, large corners or photographs beyond the portrait.
- No colour outside the tokens.
- No logos, artwork or image files from delta.dev or zed.dev.
