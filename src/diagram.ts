// The hero diagram: what gets tested (circles) feeds an evaluation at the centre
// of the QA loop. Tests (squares) exist from the Generate step on. A broken test
// (amber) goes back to be repaired; a real result goes out to the right, whether
// it passed (green) or found a bug (red triangle). The checks hang below.
//
// It is drawn twice, wide and for phones, and CSS shows the one that fits. The
// boxes in a row share one width, which follows from their longest text.
// The drawing is hidden from screen readers, which get the same facts as lists.
import { escapeHtml } from './html.ts';
import type { Diagram } from './types.ts';

const CHAR = 8.2; // Room for one character of the 14px type, on average.
const BOX_HEIGHT = 40;

// The exact width of a label. iA Writer Quattro's letters come in four widths:
// most are 0.6em, and these are a quarter or half narrower, or half wider.
const labelWidth = (label: string, size: number) =>
  [...label].reduce(
    (sum, c) =>
      sum + (/[ijlI]/.test(c) ? 0.3 : /[frt]/.test(c) ? 0.45 : /[mwMW]/.test(c) ? 0.9 : 0.6) * size,
    0
  );

// Drawn on a 16px grid: the sources, then the checks.
const ICONS: Record<string, string> = {
  agent: 'M3 5.5h10v7H3zM8 5.5V2.5M6 8.5v1M10 8.5v1M1 8v2M15 8v2',
  retrieval: 'M2.5 2.5h7M2.5 6h4M2.5 9.5h3M10 7a3 3 0 1 0 .01 0M12.2 12.2l2.3 2.3',
  model: 'M8 1.5l6 3.25v6.5L8 14.5l-6-3.25v-6.5zM2 4.75L8 8l6-3.25M8 8v6.5',
  app: 'M1.5 2.5h13v11h-13zM1.5 5.5h13M3.5 4h.5M6 4h.5',
  faithfulness: 'M3 1.5h6.5L13 5v9.5H3zM5.5 9l2 2 3.5-4',
  recall: 'M8 2l6 3-6 3-6-3zM2 8l6 3 6-3M2 11l6 3 6-3',
  tool: 'M13.8 4.6l-2.3 2.3-2.4-2.4 2.3-2.3a3.8 3.8 0 0 0-4.9 4.9L2.2 11.4a1.7 1.7 0 0 0 2.4 2.4l4.3-4.3a3.8 3.8 0 0 0 4.9-4.9z',
  judge: 'M8 1.5v13M5 14.5h6M3 4h10M3 4L1 9.5h4zM13 4l-2 5.5h4z',
  attack: 'M8 3a5 5 0 1 0 .01 0M8 1v4M8 11v4M1 8h4M11 8h4',
};

const line = (d: string) => `<path class="wire" d="${d}"/>`;

const text = (x: number, y: number, value: string, anchor = 'middle') =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}">${escapeHtml(value)}</text>`;

// A label in a box, with its icon 8px before it; the pair is centred.
function box(cx: number, y: number, width: number, label: string, icon: string, size = 14): string {
  const glyph = ICONS[icon];
  const shift = glyph ? 12 : 0;
  const left = cx - labelWidth(label, size) / 2 - shift;
  return `<g class="box"><rect x="${cx - width / 2}" y="${y}" width="${width}" height="${BOX_HEIGHT}"/>${
    glyph ? `<path class="glyph" transform="translate(${left} ${y + 12})" d="${glyph}"/>` : ''
  }${text(cx + shift, y + 25, label)}</g>`;
}

// The frame's name, on its top edge.
const tag = (x: number, y: number, label: string) => {
  const width = label.length * CHAR + 14;
  return `<g class="frame-tag"><rect x="${x}" y="${y - 11}" width="${width}" height="22"/>${text(x + width / 2, y + 5, label)}</g>`;
};

// A test is a square, and its colour says where it stands: blue until it has
// been evaluated, then green for a pass or amber if the test itself is broken.
// A real bug is a red triangle, so it doesn't rely on colour to stand out.
const square = (state: string) => (x: number, y: number) =>
  `<rect class="${state}" x="${x - 4}" y="${y - 4}" width="8" height="8"/>`;
const test = square('test');
const pass = square('pass');
const broken = square('broken');
const bug = (x: number, y: number) => `<path class="bug" d="M${x} ${y - 4.5}l5 8.5h-10z"/>`;

// A step on the track: a ring with a short tail either side, across the track.
const step = (x: number, y: number, upright: boolean) =>
  `<g class="step"><path d="${
    upright ? `M${x} ${y - 8}v5M${x} ${y + 3}v5` : `M${x - 8} ${y}h5M${x + 3} ${y}h5`
  }"/><circle cx="${x}" cy="${y}" r="3"/></g>`;

interface Track {
  at: number; // Where it lies across its direction.
  from: number;
  to: number;
  gap: number;
  rest: number; // Where any one marker sits when nothing moves.
  rings?: number[]; // Steps on it, which the markers fade out for.
  fadeOut?: number; // How long it takes to fade at its far end.
  upright?: boolean;
}

// A stretch of track whose markers seem to flow: they move along by one cycle,
// at 16px a second, and start again.
function track(
  id: string,
  cycle: ((x: number, y: number) => string)[],
  { at, from, to, gap, rest, rings = [], fadeOut = 0, upright = false }: Track
): string {
  const length = cycle.length * gap;
  const start = rest - Math.ceil((rest - from) / length + 1) * length;
  let markers = '';
  for (let i = 0; start + i * gap < to + gap; i++) {
    const along = start + i * gap;
    markers += cycle[i % cycle.length]!(upright ? at : along, upright ? along : at);
  }

  const area = upright
    ? `x="${at - 12}" y="${from}" width="24" height="${to - from}"`
    : `x="${from}" y="${at - 12}" width="${to - from}" height="24"`;
  const stops = [
    ...rings.flatMap((ring) => [
      [ring - 16, 1],
      [ring - 7, 0],
      [ring + 7, 0],
      [ring + 16, 1],
    ]),
    ...(fadeOut
      ? [
          [to - fadeOut, 1],
          [to, 0],
        ]
      : []),
  ]
    .filter(([along]) => along! >= from && along! <= to)
    .map(
      ([along, opacity]) =>
        `<stop offset="${((along! - from) / (to - from)).toFixed(4)}" stop-color="#fff" stop-opacity="${opacity}"/>`
    )
    .join('');
  return `<linearGradient id="${id}-fade" x2="${upright ? 0 : 1}" y2="${upright ? 1 : 0}">${stops}</linearGradient>
    <mask id="${id}" maskUnits="userSpaceOnUse" ${area}><rect ${area} fill="url(#${id}-fade)"/></mask>
    <g mask="url(#${id})"><g class="flow" style="--flow: ${upright ? `0, ${length}px` : `${length}px, 0`}; --flow-time: ${length / 16}s">${markers}</g></g>`;
}

// Mostly passes, and now and then a real bug.
const RESULTS = [bug, pass, pass, pass, pass, pass];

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

// One entry of the key: a marker, then what it means.
const keyEntry = (marker: typeof pass, x: number, y: number, label: string) =>
  `<g class="key">${marker(x, y - 5)}${text(x + 14, y, label, 'start')}</g>`;

// A marker that runs along a line now and then. Hidden for reduced motion.
const flight = (d: string, marker: string, delay: number) =>
  `<g class="flight" opacity="0">${marker}<animateMotion path="${d}" dur="8s" begin="${delay}s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.44;1"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.06;0.38;0.44;1" dur="8s" begin="${delay}s" repeatCount="indefinite"/></g>`;

// What is being tested travels as circles, two to a line, and a broken test
// goes back in amber.
const SOURCE = '<circle class="test" r="4"/>';
const flights = (paths: string[], retry: string) =>
  `<g class="flights">${paths
    .map((d, i) => flight(d, SOURCE, i * 1.9 - 8) + flight(d, SOURCE, i * 1.9 - 4))
    .join('')}${flight(retry, broken(0, 0), -5)}</g>`;

// The squared paper behind it: 10px squares with a stronger line every fifth,
// so the drawing's own lines fall on it. It fades towards the edges.
function paper(id: string, width: number, height: number): string {
  const fine = [10, 20, 30, 40].map((n) => `M${n} 0V50M0 ${n}H50`).join('');
  return `<pattern id="${id}-grid" width="50" height="50" patternUnits="userSpaceOnUse"><path class="grid" d="${fine}"/><path class="grid grid-strong" d="M0 0V50M0 0H50"/></pattern>
    <radialGradient id="${id}-grid-fade" r="0.62"><stop offset="0.55" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <mask id="${id}-grid-mask"><rect width="${width}" height="${height}" fill="url(#${id}-grid-fade)"/></mask>
    <rect width="${width}" height="${height}" fill="url(#${id}-grid)" mask="url(#${id}-grid-mask)"/>`;
}

const svg = (cls: string, width: number, height: number, id: string, body: string) =>
  `<svg class="${cls}" viewBox="0 0 ${width} ${height}" aria-hidden="true" focusable="false"><defs><pattern id="${id}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path class="hatch" d="M0 0v5"/></pattern></defs>${paper(id, width, height)}${body}</svg>`;

// Lays boxes out in a centred row, all wide enough for the longest text.
function row(names: string[], centre: number, gap: number, padding: number) {
  const longest = Math.max(...names.map((n) => n.length));
  const width = Math.ceil((longest * CHAR + padding) / 10) * 10;
  return names.map((_, i) => ({
    cx: centre + (i - (names.length - 1) / 2) * (width + gap),
    width,
  }));
}

function wide(d: Diagram): string {
  const [cx, cy] = [500, 180];
  const steps = d.loop.steps;
  const at = [108, 228, 348];
  const outcome = 772;
  // The key, centred under the results.
  const passWidth = d.key.pass.length * CHAR + 38;
  const keyStart = outcome - (passWidth + d.key.bug.length * CHAR + 10) / 2;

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
  // Leaves by the core's side, clear of the lines above and the plates behind.
  const retry = `M${cx - 50} ${cy + 20}H${cx - 70}V232H${at[1]}V${cy + 13}`;

  const checks = row(
    d.checks.map((c) => c.name),
    cx,
    15,
    48
  );
  const stem = `M${cx} ${cy + 30}V290M${checks[0]!.cx} 290H${checks.at(-1)!.cx}${checks.map((c) => `M${c.cx} 290V330`).join('')}`;

  return svg(
    'diagram-wide',
    1000,
    390,
    'hatch-wide',
    `<rect class="frame" x="20" y="100" width="960" height="160"/>
    ${wires.map((w) => line(w)).join('')}${line(stem)}
    ${tag(30, 100, d.loop.label)}
    ${sources.map((s, i) => box(s.cx, 20, s.width, d.sources[i]!.name, d.sources[i]!.icon)).join('')}
    ${line(`M${at[0]! + 3} ${cy}H${at[1]! - 3}`)}
    ${track('tests-wide', [test], { at: cy, from: at[1]!, to: cx - 50, gap: 24, rest: at[1]!, rings: at.slice(1) })}
    ${track('results-wide', RESULTS, { at: cy, from: cx + 61, to: 964, gap: 24, rest: 676, rings: [outcome], fadeOut: 100 })}
    ${at.map((x, i) => step(x, cy, true) + text(x, cy - 18, steps[i]!)).join('')}
    ${step(outcome, cy, true)}${text(outcome, cy - 18, d.outcome)}
    ${keyEntry(pass, keyStart, cy + 40, d.key.pass)}${keyEntry(bug, keyStart + passWidth, cy + 40, d.key.bug)}
    ${line(retry)}${line(`M${at[1]! - 4} ${cy + 17}l4-4 4 4`)}
    ${text((at[1]! + cx - 70) / 2, 250, d.loop.retry)}
    ${flights(wires, retry)}
    ${core(cx, cy, 'hatch-wide')}
    ${text(cx, cy - 40, steps[3]!)}
    ${checks.map((c, i) => box(c.cx, 330, c.width, d.checks[i]!.name, d.checks[i]!.icon)).join('')}`
  );
}

function narrow(d: Diagram): string {
  const cx = 160;
  const steps = d.loop.steps;
  const at = [184, 236, 288];
  const cy = 352;
  const columns = [76, 244];
  const boxWidth = 152;
  const type = 13; // Its text size, as set in css/style.css.
  const side = 304; // Where lines run down past the steps' names.

  const spots = [0, 1, 2, 3].map((i) => ({ x: columns[i % 2]!, y: i < 2 ? 8 : 64 }));
  const stub = (x: number, y: number) => `M${x < cx ? 152 : 168} ${y}H${cx}`;
  // Down between the boxes, then beside the steps to the core.
  const wires = spots.map(({ x, y }) => `${stub(x, y + 20)}V118H${side}V${cy - 16}H${cx + 50}`);
  const inlet = `${spots.map(({ x, y }) => stub(x, y + 20)).join('')}M${cx} 28V118H${side}V${cy - 16}H${cx + 50}`;
  const retry = `M${cx - 50} ${cy}H88V${at[1]}H${cx - 13}`;

  const rows = [518, 574, 630];
  const checkAt = (i: number) =>
    i === 4 ? { x: cx, y: rows[2]! } : { x: columns[i % 2]!, y: rows[Math.floor(i / 2)]! };
  // The checks hang from the core, as they do on the wide drawing.
  const stem = `M${cx + 50} ${cy + 20}H${side}V504H${cx}V${rows[2]}${[0, 1, 2, 3].map((i) => stub(checkAt(i).x, checkAt(i).y + 20)).join('')}`;

  return svg(
    'diagram-narrow',
    320,
    678,
    'hatch-narrow',
    `<rect class="frame" x=".5" y="132" width="319" height="358"/>
    ${line(inlet)}${line(stem)}
    ${tag(8, 132, d.loop.label)}
    ${spots.map(({ x, y }, i) => box(x, y, boxWidth, d.sources[i]!.name, d.sources[i]!.icon, type)).join('')}
    ${line(`M${cx} ${at[0]! + 3}V${at[1]! - 3}`)}
    ${track('tests-narrow', [test], { at: cx, from: at[1]!, to: cy - 30, gap: 26, rest: at[1]!, rings: at.slice(1), upright: true })}
    ${track('results-narrow', RESULTS, { at: cx, from: cy + 41, to: 454, gap: 18, rest: 424, fadeOut: 16, upright: true })}
    ${at.map((y, i) => step(cx, y, false) + text(cx + 18, y + 5, steps[i]!, 'start')).join('')}
    ${line(retry)}${line(`M${cx - 17} ${at[1]! - 4}l4 4-4 4`)}
    ${d.loop.retry
      .split(' ')
      .map((word, i, words) => text(78, 299 + (i - (words.length - 1) / 2) * 18, word, 'end'))
      .join('')}
    ${flights(wires, retry)}
    ${core(cx, cy, 'hatch-narrow')}
    ${text(cx + 70, cy + 7, steps[3]!, 'start')}
    ${keyEntry(pass, 194, 419, d.key.pass)}${keyEntry(bug, 194, 441, d.key.bug)}
    ${text(cx, 470, d.outcome)}
    ${d.checks.map(({ name, icon }, i) => box(checkAt(i).x, checkAt(i).y, i === 4 ? 320 - 1 : boxWidth, name, icon, type)).join('')}`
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
          <ul id="diagram-checks">${items(d.checks.map((c) => c.name))}</ul>
          <p>${escapeHtml(d.outcome)}: ${escapeHtml(d.key.pass)}, ${escapeHtml(d.key.bug)}</p>
        </div>
        ${wide(d)}
        ${narrow(d)}
      </figure>`;
}
