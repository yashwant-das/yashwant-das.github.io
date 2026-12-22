// The hero diagram: what gets tested feeds an evaluation at the centre of the
// QA loop. Tests come in from the left, failures go back to be repaired, results
// that pass go out to the right, and the checks behind them hang below.
//
// It is drawn twice, wide and for phones, and CSS shows the one that fits. A
// box's width follows from the length of its text.
// The drawing is hidden from screen readers, which get the same facts as lists.
import { escapeHtml } from './html.ts';
import type { Diagram } from './types.ts';

const CHAR = 8.2; // Room for one character of the 14px type, on average.
const BOX_HEIGHT = 40;

// Drawn on a 16px grid, in the order of the sources.
const ICONS: Record<string, string> = {
  agent: 'M3 5.5h10v7H3zM8 5.5V2.5M6 8.5v1M10 8.5v1M1 8v2M15 8v2',
  retrieval: 'M2.5 2.5h7M2.5 6h4M2.5 9.5h3M10 7a3 3 0 1 0 .01 0M12.2 12.2l2.3 2.3',
  model: 'M8 1.5l6 3.25v6.5L8 14.5l-6-3.25v-6.5zM2 4.75L8 8l6-3.25M8 8v6.5',
  app: 'M1.5 2.5h9v7h-9zM10.5 6h4v8h-4M4 12.5h4',
};

const line = (d: string, cls = 'wire') => `<path class="${cls}" d="${d}"/>`;

const text = (x: number, y: number, value: string, anchor = 'middle') =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}">${escapeHtml(value)}</text>`;

function box(cx: number, y: number, width: number, label: string, icon?: string): string {
  const glyph = icon ? ICONS[icon] : undefined;
  const shift = glyph ? 12 : 0;
  const left = cx - (label.length * CHAR) / 2 - shift;
  return `<g class="box"><rect x="${cx - width / 2}" y="${y}" width="${width}" height="${BOX_HEIGHT}"/>${
    glyph ? `<path class="glyph" transform="translate(${left} ${y + 12})" d="${glyph}"/>` : ''
  }${text(cx + shift, y + 25, label)}</g>`;
}

// The frame's name, on its top edge.
const tag = (x: number, y: number, label: string) => {
  const width = label.length * CHAR + 14;
  return `<g class="frame-tag"><rect x="${x}" y="${y - 11}" width="${width}" height="22"/>${text(x + width / 2, y + 5, label)}</g>`;
};

// A test before it has been evaluated, and one that passed.
const test = (x: number, y: number, opacity = 1) =>
  `<rect class="test" x="${x - 4}" y="${y - 4}" width="8" height="8" opacity="${opacity}"/>`;
const pass = (x: number, y: number, opacity = 1) =>
  `<path class="pass" d="M${x - 4.5} ${y}l3 3.5 6-7" opacity="${opacity}"/>`;

// A step on the track: a ring with a short tail either side, across the track.
const step = (x: number, y: number, upright: boolean, opacity = 1) =>
  `<g class="step" opacity="${opacity}"><path d="${upright ? `M${x} ${y - 8}v16` : `M${x - 8} ${y}h16`}"/><circle cx="${x}" cy="${y}" r="3.5"/></g>`;

// The evaluation: a hatched plate with a tick, on two more like it.
function core(cx: number, cy: number, id: string): string {
  const [x, y] = [cx - 50, cy - 30];
  return `<g class="core">
    <rect class="echo far" x="${x + 10}" y="${y + 10}" width="100" height="60"/>
    <rect class="echo" x="${x + 5}" y="${y + 5}" width="100" height="60"/>
    <rect class="plate" x="${x}" y="${y}" width="100" height="60"/>
    <rect x="${x}" y="${y}" width="100" height="60" fill="url(#${id})"/>
    <rect class="plate" x="${cx - 20}" y="${cy - 20}" width="40" height="40"/>
    <path class="core-tick" d="M${cx - 9} ${cy + 1}l6 7 12-15"/>
  </g>`;
}

// A marker that runs along a line now and then. Hidden for reduced motion.
const flight = (d: string, cls: string, seconds: number, delay: number) =>
  `<g class="flight" opacity="0"><rect class="${cls}" x="-4" y="-4" width="8" height="8"/><animateMotion path="${d}" dur="${seconds}s" begin="${delay}s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.4;1"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.05;0.35;0.4;1" dur="${seconds}s" begin="${delay}s" repeatCount="indefinite"/></g>`;

const flights = (paths: string[], retry: string) =>
  `<g class="flights">${paths.map((d, i) => flight(d, 'test', 7, i * 1.7)).join('')}${flight(retry, 'test', 7, 3)}</g>`;

const svg = (cls: string, width: number, height: number, id: string, body: string) =>
  `<svg class="${cls}" viewBox="0 0 ${width} ${height}" aria-hidden="true" focusable="false"><defs><pattern id="${id}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path class="hatch" d="M0 0v5"/></pattern></defs>${body}</svg>`;

// Lays boxes out in a centred row, each as wide as its text.
function row(names: string[], centre: number, gap: number, padding: number) {
  const widths = names.map((n) => Math.round(n.length * CHAR + padding));
  let x = centre - (widths.reduce((a, b) => a + b, 0) + gap * (names.length - 1)) / 2;
  return widths.map((width) => {
    const cx = x + width / 2;
    x += width + gap;
    return { cx, width };
  });
}

function wide(d: Diagram): string {
  const [cx, cy] = [500, 180];
  const steps = d.loop.steps;
  const at = [108, 228, 348];
  const after = [652, 796];

  const sources = row(
    d.sources.map((s) => s.name),
    cx,
    30,
    60
  );
  // The outer two lines turn lower down than the inner two, so none cross.
  const ports = [cx - 45, cx - 35, cx + 35, cx + 45];
  const wires = sources.map(({ cx: x }, i) => {
    const turn = i === 0 || i === 3 ? 120 : 75;
    return `M${x} 60V${turn}H${ports[i]}V${cy - 30}`;
  });
  const retry = `M${cx - 45} ${cy + 30}V232H${at[1]}V${cy + 13}`;

  // Everything on the track is 24 apart.
  let track = '';
  for (let x = 60; x < cx - 56; x += 24) {
    if (!at.includes(x)) track += test(x, cy, Math.min(1, (x - 36) / 72));
  }
  for (let x = cx + 80; x < 960; x += 24) {
    if (!after.includes(x)) track += pass(x, cy, Math.min(1, (964 - x) / 96));
  }

  const checks = row(d.checks, cx, 16, 30);
  // The middle line runs straight down from the core, even if its box is a
  // few pixels off centre.
  const centres = checks.map((c, i) => (i === 2 ? cx : c.cx));
  const stem = `M${cx} ${cy + 30}V290M${centres[0]} 290H${centres.at(-1)}${centres.map((x) => `M${x} 290V330`).join('')}`;

  return svg(
    'diagram-wide',
    1000,
    390,
    'hatch-wide',
    `<rect class="frame" x="20" y="100" width="960" height="160"/>
    ${wires.map((w) => line(w)).join('')}${line(stem)}
    ${tag(30, 100, d.loop.label)}
    ${sources.map((s, i) => box(s.cx, 20, s.width, d.sources[i]!.name, d.sources[i]!.icon)).join('')}
    ${track}
    ${at.map((x, i) => step(x, cy, true) + text(x, cy - 18, steps[i]!)).join('')}
    ${after.map((x) => step(x, cy, true)).join('')}
    ${text(770, cy - 18, d.outcome)}
    ${line(retry, 'retry-line')}${line(`M${at[1]! - 4} ${cy + 17}l4-4 4 4`, 'retry-line')}
    ${text((at[1]! + cx - 45) / 2, 250, d.loop.retry)}
    ${flights(wires, retry)}
    ${core(cx, cy, 'hatch-wide')}
    ${text(cx, cy - 40, steps[3]!)}
    ${checks.map((c, i) => box(c.cx, 330, c.width, d.checks[i]!)).join('')}`
  );
}

function narrow(d: Diagram): string {
  const cx = 160;
  const steps = d.loop.steps;
  const at = [184, 236, 288];
  const cy = 352;
  const columns = [73, 247];

  const spots = [0, 1, 2, 3].map((i) => ({ x: columns[i % 2]!, y: i < 2 ? 8 : 64 }));
  const stub = (x: number, y: number) => `M${x < cx ? 146 : 174} ${y}H${cx}`;
  const wires = spots.map(({ x, y }) => `${stub(x, y + 20)}V168`);
  const retry = `M${cx - 50} ${cy}H88V${at[1]}H${cx - 13}`;

  let track = '';
  for (const y of [201, 219, 253, 271, 305]) track += test(cx, y);
  for (const y of [406, 424, 442]) track += pass(cx, y);

  const rows = [518, 574, 630];
  const checkAt = (i: number) =>
    i === 4 ? { x: cx, y: rows[2]! } : { x: columns[i % 2]!, y: rows[Math.floor(i / 2)]! };
  const stem = `M${cx} 476V${rows[2]}${[0, 1, 2, 3].map((i) => stub(checkAt(i).x, checkAt(i).y + 20)).join('')}`;

  return svg(
    'diagram-narrow',
    320,
    678,
    'hatch-narrow',
    `<rect class="frame" x=".5" y="132" width="319" height="358"/>
    ${wires.map((w) => line(w)).join('')}${line(stem)}
    ${tag(8, 132, d.loop.label)}
    ${spots.map(({ x, y }, i) => box(x, y, 146, d.sources[i]!.name, d.sources[i]!.icon)).join('')}
    ${track}
    ${at.map((y, i) => step(cx, y, false) + text(cx + 18, y + 5, steps[i]!, 'start')).join('')}
    ${line(retry, 'retry-line')}${line(`M${cx - 17} ${at[1]! - 4}l4 4-4 4`, 'retry-line')}
    ${d.loop.retry
      .split(' ')
      .map((word, i) => text(78, 274 + i * 18, word, 'end'))
      .join('')}
    ${flights(wires, retry)}
    ${core(cx, cy, 'hatch-narrow')}
    ${text(cx + 70, cy + 5, steps[3]!, 'start')}
    ${text(cx, 470, d.outcome)}
    ${d.checks.map((name, i) => box(checkAt(i).x, checkAt(i).y, i === 4 ? 320 - 1 : 146, name)).join('')}`
  );
}

export function renderDiagram(d: Diagram): string {
  const items = (names: string[]) => names.map((n) => `<li>${escapeHtml(n)}</li>`).join('');
  return `<figure class="diagram" aria-labelledby="diagram-title">
        <figcaption class="sr-only" id="diagram-title">What I test, and how</figcaption>
        <div class="sr-only">
          <ul id="diagram-sources">${items(d.sources.map((s) => s.name))}</ul>
          <p>${escapeHtml(d.loop.label)}</p>
          <ol id="diagram-steps">${items(d.loop.steps)}</ol>
          <p>${escapeHtml(d.loop.retry)}</p>
          <ul id="diagram-checks">${items(d.checks)}</ul>
          <p>${escapeHtml(d.outcome)}</p>
        </div>
        ${wide(d)}
        ${narrow(d)}
      </figure>`;
}
