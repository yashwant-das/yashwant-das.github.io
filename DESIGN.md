---
name: Yashwant Das
description: Ruled sections in a hatched frame beside a fixed sidebar, built on delta.dev's measurements, led by a diagram of the agentic QA loop.
colors:
  canvas: '#f8f9fb'
  hatch: '#eceff4'
  panel: '#fafcfd'
  subtle: '#f3f5f7'
  selected: '#d8dbdd'
  line: '#ced1d3'
  line-soft: '#d8dbdd'
  ink: '#212427'
  muted: '#585b5e'
  accent: '#1348dc'
  on-accent: '#fafcfd'
  brand: '#155dfc'
  focus: '#2b7fff'
  button-text: '#1c398e'
  button-line: 'rgb(44 128 255 / 0.25)'
  small-text: '#3f4345'
  token: '#dbeafe'
  well-top: '#fafcfd'
  well-end: '#f3f5f7'
  well-frame: '#fafcfd'
  well-box: '#fafcfd'
  well-core: '#f3f5f7'
  node: '#fafcfd'
  success: '#168c28'
  fail: '#d5442c'
  repair: '#a87400'
  canvas-dark: '#060709'
  hatch-dark: '#101214'
  panel-dark: '#101315'
  subtle-dark: '#0c0f11'
  selected-dark: '#212427'
  line-dark: '#222528'
  line-soft-dark: '#202325'
  ink-dark: '#dde0e2'
  muted-dark: '#a2a6a9'
  button-text-dark: '#dbeafe'
  small-text-dark: '#dde0e2'
  well-top-dark: '#0c0f11'
  well-end-dark: '#070a0c'
  well-frame-dark: '#0c0f11'
  well-box-dark: '#0f1214'
  well-core-dark: '#070a0c'
  node-dark: '#060709'
  success-dark: '#7bd979'
  fail-dark: '#f5725b'
  repair-dark: '#f0b429'
  brand-dark: '#2b7fff'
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

The tokens in `css/style.css` are the source of truth. Their base is delta.dev's page, measured at 1440px and 390px in both themes, with zed.dev's blues as the highlight. The earlier Figma file "Portfolio redesign" shows a previous version.

## Colours

- **Canvas, hatch:** the frame, the strips beside the sections and the bands between them.
- **Panel, subtle, selected:** sections and sidebar, hover fills, and the pressed theme button.
- **Line, line-soft:** borders, then the finer rules in the hero and sidebar.
- **Ink, muted:** headings and labels, then secondary text.
- **Accent, brand:** blue for the primary button and current nav item; the brighter brand blue for the diagram and the current result's bar.
- **Success:** passes in the diagram, ticks beside a result, the top bar and a model's gain.
- **Fail:** red, only for a real bug, in the diagram and the bar across the top.
- **Repair:** amber, only for a broken test on its way back.
- **Top bar:** a test run in the diagram's colours: 35% brand for tests, 60% success for passes, 5% fail for a bug.

## Layout

| Part                  | Desktop (1024px up)                      | Phone                |
| --------------------- | ---------------------------------------- | -------------------- |
| Frame                 | 16px hatched, top and bottom             | 16px on every side   |
| Page                  | 1200px: sidebar 1 part, sections 4 parts | full width           |
| Sidebar               | full height                              | 56px bar with a menu |
| Top bar               | 6px, stays in view                       | 6px, under the bar   |
| Section padding       | 32px sides                               | 16px sides           |
| Hero                  | 48px top and bottom                      | 24px                 |
| Band between sections | 16px                                     | 16px                 |

Layouts inside the sections follow their own width: two-column cards and four-column cells from 640px, and the wide diagram from 780px.

## Components

- **Buttons:** 30px high, or 24px inside a card, with 2px corners and a darker inner bottom edge. A button to a profile leads with that site's 14px logo. A ↗ ends the links to one project, model or article. On hover a 1px ring, 2px away, replaces that edge: blue for the primary button and menu links, grey for the rest.
- **Keyboard focus:** a 3px blue ring, 2px away, or 3px inside anything that fills its cell.
- **Mark:** YD in Lilex, in the text colour, on a blue-edged plate with a green and a red one behind it, stacked like solid pages and each lighter than the last: the stacked evaluation at the centre of the diagram, in the colours of the test-run bar. It sits 26px high beside the name, its front plate centred over the menu's branch, and stays still. Browser tabs and phones get a plain version, white letters on solid blue, that holds up at 16px in both themes.
- **Portrait:** only in the link preview image and the structured data, not on the page.
- **Sidebar menu:** nodes on a branch, the current one ringed in blue with its label on the accent. Decorative branches run on below it, their nodes glowing faintly now and then, each at its own pace and each time in the next of the mark's blue, green and red. They glow only beside the hero, go dark once the reader scrolls on, and stay still for reduced motion.
- **Theme switch:** light, dark, system; the pressed one has a grey fill and a blue icon.
- **Diagram:** a 1000 x 390 drawing. What gets tested travels in as circles to a blue-hatched evaluation at the centre of the QA loop; tests flow in from Generate as blue squares, broken ones go back for repair in amber along a grey line, results flow out as green squares with the odd red triangle for a real bug, named in a small key, and the checks hang below. It sits on a 10px grid that fades at the edges. Phones get a 320px drawing that shrinks to fit but never grows, so its text stays at or below 13px.
- **Project card:** a title saying what it does, one sentence, one result beside a tick, the stack, and a link.
- **Model card:** a title saying what it does, the model name in small italics, one sentence, and a thin bar per measure, with the current result in blue, its gain in points in green and any earlier result in soft blue, then a link.

## Don'ts

- No shadows, large corners or photographs.
- No colour outside the tokens.
- No logos, artwork or image files from delta.dev or zed.dev.
