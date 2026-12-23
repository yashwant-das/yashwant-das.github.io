// Turns data/content.json into the page's static HTML. Runs at build time (and
// on every dev-server request) from vite.config.ts, so the shipped page is plain
// HTML with no client-side rendering, loading states or layout shift.
import { renderDiagram } from './diagram.ts';
import { escapeHtml } from './html.ts';
import type { Article, Model, PortfolioData, Project, SectionId } from './types.ts';

export type IconResolver = (name: string | undefined) => string | null;

export interface RenderedPage {
  head: string;
  body: string;
}

const NAV: { id: SectionId; label: string }[] = [
  { id: 'work', label: 'Work' },
  { id: 'models', label: 'Models' },
  { id: 'brands', label: 'Clients' },
  { id: 'toolbox', label: 'Stack' },
  { id: 'writing', label: 'Writing' },
  { id: 'contact', label: 'Contact' },
];

// Socials in the hero; the first is the primary button, here and in the
// closing contact. There is no email: people reach out on LinkedIn.
const HERO_SOCIALS = ['LinkedIn', 'GitHub'];

const line = (cls: string, box: number, d: string) =>
  `<svg class="${cls}" viewBox="0 0 ${box} ${box}" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;

// Every link that leaves the site opens a new tab, and warns screen readers.
const NEW_TAB = '<span class="sr-only"> (opens in a new tab)</span>';
const ARROW = `${line('arrow', 12, 'M2.5 9.5l7-7M4 2.5h5.5V8')}${NEW_TAB}`;
const CHECK = line('check', 12, 'M1.5 6.5l3 3 6-7');
const MENU_ICON = line('icon-menu', 16, 'M1 3h14M1 8h14M1 13h14');

// The site's mark: the initials on a plate with two more behind it, like the
// core of the hero's diagram. The letters are outlines of Lilex Regular.
// public/favicon.svg is the plain version for small sizes.
const MARK =
  '<svg class="mark" id="mark" viewBox="0 0 34 26" aria-hidden="true" focusable="false"><path class="mark-plate far" d="M6.5 6.5h27v19h-27z"/><path class="mark-plate near" d="M3.5 3.5h27v19h-27z"/><path class="mark-plate" d="M.5.5h27v19H.5z"/><path class="mark-letters" d="M9.61 14.75L9.61 11.02L6.33 5.25L7.64 5.25L9 7.73L10.16 9.89L10.21 9.89L11.39 7.73L12.75 5.25L14.03 5.25L10.75 11.02L10.75 14.75zM15.56 5.25L18.21 5.25Q19.95 5.25 20.81 6.45Q21.67 7.66 21.67 10Q21.67 12.34 20.81 13.55Q19.95 14.75 18.21 14.75L15.56 14.75zM18.16 13.76Q19.29 13.76 19.87 12.95Q20.46 12.16 20.46 10.73L20.46 9.27Q20.46 7.84 19.87 7.03Q19.29 6.24 18.16 6.24L16.7 6.24L16.7 13.76z"/></svg>';

const THEMES = [
  {
    id: 'light',
    label: 'Light',
    icon: '<circle cx="8" cy="8" r="3"/><path d="M8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.4 1.4M11.6 11.6 13 13M3 13l1.4-1.4M11.6 4.4 13 3"/>',
  },
  { id: 'dark', label: 'Dark', icon: '<path d="M13.5 9.5a6 6 0 1 1-7-7 5 5 0 0 0 7 7Z"/>' },
  { id: 'system', label: 'System', icon: '<path d="M2 3h12v8H2zM6 14h4M8 11v3"/>' },
];

let iconCopy = 0;

// Icons are decorative (their names are in the text beside them), and one icon
// can appear several times, so each copy gets its own ids.
function decorate(svg: string | null): string {
  if (!svg) return '';
  const ids = [...svg.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1] as string);
  let out = svg.replace('<svg ', '<svg aria-hidden="true" focusable="false" ');
  if (ids.length > 0) {
    const n = ++iconCopy;
    for (const id of ids) {
      out = out
        .replaceAll(`id="${id}"`, `id="${id}-${n}"`)
        .replaceAll(`url(#${id})`, `url(#${id}-${n})`)
        .replaceAll(`href="#${id}"`, `href="#${id}-${n}"`);
    }
  }
  return out;
}

// Every client logo is set to one height. The aspect ratio gives it its width.
function logoRatio(svg: string): string {
  const box = svg
    .match(/viewBox="([^"]+)"/)?.[1]
    ?.trim()
    .split(/[\s,]+/)
    .map(Number);
  const ratio = box && box[2] && box[3] ? box[2] / box[3] : 1;
  return ` style="aspect-ratio: ${ratio.toFixed(3)}"`;
}

function isVisible(data: PortfolioData, id: SectionId, hasContent: boolean): boolean {
  return data.visibility?.[id] !== false && hasContent;
}

function external(url: string): string {
  return `href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer"`;
}

// A profile's logo is the one named after its label (Hugging Face -> huggingface).
function profileLogo(icon: IconResolver, profile: string): string {
  return decorate(icon(profile.toLowerCase().replace(/\s/g, '')));
}

// A button to a profile leads with that site's logo. One to a single project or
// model has no logo, and ends in the arrow instead.
function button(
  logo: string,
  label: string,
  url: string,
  { primary = false, context = '' }: { primary?: boolean; context?: string } = {}
): string {
  const text = context
    ? label.replace(' ', `<span class="sr-only"> ${escapeHtml(context)}</span> `)
    : label;
  return `<a class="btn${primary ? ' btn-primary' : ''}" ${external(url)}>${logo}<span>${text}</span>${logo ? NEW_TAB : ARROW}</a>`;
}

// The sidebar: on a wide window it stays put beside the page; on a small one it
// is a bar across the top, with the links and theme switch behind a menu button.
function renderSidebar(data: PortfolioData, visible: Set<SectionId>): string {
  const links = [
    '<li><a href="#top" aria-current="true"><span>Home</span></a></li>',
    ...NAV.filter((item) => visible.has(item.id)).map(
      (item) => `<li><a href="#${item.id}"><span>${item.label}</span></a></li>`
    ),
  ].join('');

  return `<header class="sidebar" id="sidebar">
    <a class="brand" href="#top">${MARK}<span>${escapeHtml(data.name)}</span></a>
    <button class="menu-button" id="menu-button" type="button" aria-expanded="false" aria-controls="menu" aria-label="Menu">${MENU_ICON}</button>
    <div class="menu" id="menu">
      <nav id="site-nav" aria-label="Sections"><ul role="list">${links}</ul></nav>
      ${renderBranches()}
      <div class="theme-switch" role="group" aria-label="Theme">${THEMES.map(
        (t) =>
          `<button type="button" data-theme-choice="${t.id}" aria-pressed="${t.id === 'system'}" aria-label="${t.label}" title="${t.label}"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true" focusable="false">${t.icon}</svg></button>`
      ).join('')}</div>
    </div>
  </header>`;
}

// The dots on each branch, in rows from the top, starting with the menu's own
// line, which runs on down from Contact. Every other branch leaves the one before
// it one row above its own first dot, where that one has a dot too, and the
// gaps between dots grow on the way down.
const BRANCHES = [
  [-1, 5, 10, 15, 21, 28, 35, 43, 52, 61],
  [0, 3, 7, 12, 18, 24, 31, 38, 46, 55, 64],
  [1, 5, 10],
  [6, 9, 14, 20, 27, 34, 41, 49, 58, 67],
  [10, 15, 21, 28, 35, 43, 52, 61],
  [16, 22, 29, 36, 44, 53, 62],
  [23, 30, 37, 45, 54, 63],
  [31, 38, 47, 56, 65],
  [39, 48, 57, 66],
];

// A number from 0 to 1 that looks random but is the same in every build.
function scatter(seed: number): number {
  const n = Math.sin(seed * 12.9898) * 43758.5453;
  return n - Math.floor(n);
}

// Test branches running down from the menu, purely as decoration. Each node
// glows now and then at a pace of its own, each time in the mark's next colour.
function renderBranches(): string {
  const height = 1600;
  const x = (branch: number) => branch * 20 + 0.5;
  const y = (row: number) => row * 22 + 48;
  const lines = BRANCHES.map(([first], i) => {
    if (i === 0) return `M${x(0)} 0V${height}`;
    // The third branch joins the second again; the rest run on.
    const end = i === 2 ? `V${y(17)}L${x(1)} ${y(18)}` : `V${height}`;
    return `M${x(i - 1)} ${y(first! - 1)}L${x(i)} ${y(first!)}${end}`;
  }).join('');
  const nodes = BRANCHES.flatMap((rows, i) =>
    rows.map((row) => ({ seed: i * 100 + row + 1, at: `cx="${x(i)}" cy="${y(row)}" r="2.5"` }))
  );
  const dots = nodes.map(({ at }) => `<circle ${at}/>`).join('');
  const glows = nodes
    .map(({ seed, at }) => {
      const turn = Math.floor(scatter(seed) * 3);
      const pace = 14 + scatter(seed + 0.3) * 10;
      const start = scatter(seed + 0.6) * pace;
      return `<circle class="glow" ${at} style="--pace:${pace.toFixed(1)}s;--start:-${start.toFixed(1)}s;--turn:${turn}"/>`;
    })
    .join('');
  return `<div class="branches" aria-hidden="true"><svg width="180" height="${height}" viewBox="0 0 180 ${height}" focusable="false"><path d="${lines}"/>${dots}<g class="glows">${glows}</g></svg></div>`;
}

function renderHero(data: PortfolioData, visible: Set<SectionId>, icon: IconResolver): string {
  const socials = data.contact.socials ?? {};
  // Non-breaking spaces keep "Bengaluru (IST)" on one line.
  const role = data.location
    ? `${data.role} in ${data.location.replace(/ /g, '\u00a0')}`
    : data.role;
  const actions = HERO_SOCIALS.filter((label) => socials[label])
    .map((label, i) =>
      button(profileLogo(icon, label), label, socials[label] ?? '', { primary: i === 0 })
    )
    .join('');

  return `<section class="hero-section" id="top" aria-labelledby="hero-title">
      <div class="hero">
        <p class="hero-role">${escapeHtml(role)}</p>
        <h1 id="hero-title">${escapeHtml(data.headline)}</h1>
        <p class="hero-statement">${escapeHtml(data.statement)}</p>
        ${visible.has('contact') && actions ? `<div class="actions">${actions}</div>` : ''}
      </div>
      ${visible.has('diagram') && data.diagram ? renderDiagram(data.diagram) : ''}
    </section>`;
}

// A section: a hatched gap, a header with an optional line and link, then the body.
function section(id: SectionId, title: string, body: string, intro = '', link = ''): string {
  return `<section class="section" id="${id}" aria-labelledby="${id}-title">
      <div class="section-head">
        <div>
          <h2 id="${id}-title">${escapeHtml(title)}</h2>
          ${intro ? `<p>${escapeHtml(intro)}</p>` : ''}
        </div>
        ${link}
      </div>
      ${body}
    </section>`;
}

function renderProject(p: Project): string {
  // The title says what it does; the link's accessible name says which repo.
  const repo = p.code.split('/').pop() ?? p.title;
  return `<li class="card">
          <h3>${escapeHtml(p.title)}</h3>
          <p>${escapeHtml(p.description)}</p>
          ${p.result ? `<p class="result">${CHECK}<span>${escapeHtml(p.result)}</span></p>` : ''}
          ${p.stack?.length ? `<p class="card-stack">${escapeHtml(p.stack.join(', '))}</p>` : ''}
          ${button('', 'View on GitHub', p.code, { context: repo })}
        </li>`;
}

function renderWork(data: PortfolioData, icon: IconResolver): string {
  const projects = (data.projects ?? []).filter((p) => !p.disabled);
  const github = data.contact.socials?.GitHub;
  return section(
    'work',
    'Selected work',
    `<ul class="cards" role="list">${projects.map(renderProject).join('')}</ul>`,
    data.intros?.work,
    github ? button(profileLogo(icon, 'GitHub'), 'All projects on GitHub', github) : ''
  );
}

// One bar per measure. The last is the current result, and marks what it gained
// on the one before it, in percentage points.
function renderMeasure(
  { label, value }: Model['measures'][number],
  i: number,
  all: Model['measures']
) {
  const now = i === all.length - 1;
  const gain = now && i > 0 ? Math.round((value - all[i - 1]!.value) * 10) / 10 : 0;
  const bar = (share: number, cls = '') => `<span${cls} style="width: ${share}%"></span>`;
  const [bars, note] =
    gain > 0
      ? [
          bar(value - gain) + bar(gain, ' class="gain"'),
          `<span class="gain">+${gain}<span class="sr-only"> points, to</span></span> `,
        ]
      : [bar(value), ''];
  return `<div${now ? ' class="now"' : ''}><dt>${escapeHtml(label)}</dt><dd><span class="track" aria-hidden="true">${bars}</span><span class="value">${note}${value}%</span></dd></div>`;
}

function renderModel(m: Model): string {
  return `<li class="card">
          <h3>${escapeHtml(m.title)}</h3>
          <p class="model-name">${escapeHtml(m.name)}</p>
          <p>${escapeHtml(m.description)}</p>
          <dl class="bars">${m.measures.map(renderMeasure).join('')}</dl>
          ${button('', 'View on Hugging Face', m.url, { context: m.name })}
        </li>`;
}

function renderModels(data: PortfolioData, icon: IconResolver): string {
  const models = (data.models ?? []).filter((m) => !m.disabled);
  const profile = data.contact.socials?.['Hugging Face'];
  return section(
    'models',
    'Fine-tuned models',
    `<ul class="cards" role="list">${models.map(renderModel).join('')}</ul>`,
    data.intros?.models,
    profile ? button(profileLogo(icon, 'Hugging Face'), 'Models on Hugging Face', profile) : ''
  );
}

function renderBrands(data: PortfolioData, icon: IconResolver): string {
  const tiles = brandsOf(data)
    .map((brand) => {
      const svg = icon(brand.logo);
      return `<li>${
        svg
          ? `<span class="brand-logo"${logoRatio(svg)}>${decorate(svg)}</span><span class="sr-only">${escapeHtml(brand.name)}</span>`
          : `<span>${escapeHtml(brand.name)}</span>`
      }</li>`;
    })
    .join('');
  return section(
    'brands',
    'Companies and clients',
    `<ul class="cells brands" role="list">${tiles}</ul>`
  );
}

function brandsOf(data: PortfolioData) {
  return (data.brands?.items ?? []).filter((b) => !b.disabled);
}

function renderStack(data: PortfolioData): string {
  const items = (data.toolbox?.items ?? []).filter((t) => !t.disabled);
  const rows = (data.toolbox?.groups ?? [])
    .map((group) => ({
      label: group.label,
      names: items.filter((t) => t.group === group.id).map((t) => t.name),
    }))
    .filter((g) => g.names.length > 0)
    .map(
      (g) => `<div><dt>${escapeHtml(g.label)}</dt><dd>${escapeHtml(g.names.join(', '))}</dd></div>`
    )
    .join('');
  return section('toolbox', 'Stack', `<dl class="stack">${rows}</dl>`, data.intros?.toolbox);
}

function renderArticle(article: Article): string {
  return `<li><a class="row" ${external(article.url)}>
            <span class="row-main"><span class="row-title">${escapeHtml(article.title)}</span>${
              article.description
                ? ` <span class="row-desc">${escapeHtml(article.description)}</span>`
                : ''
            }</span>${ARROW}
          </a></li>`;
}

function renderWriting(data: PortfolioData, icon: IconResolver): string {
  const articles = (data.articles ?? []).filter((a) => !a.disabled);
  const medium = data.contact.socials?.Medium;
  return section(
    'writing',
    'Writing',
    `<ul class="rows" role="list">${articles.map(renderArticle).join('')}</ul>`,
    '',
    medium ? button(profileLogo(icon, 'Medium'), 'More on Medium', medium) : ''
  );
}

// The page ends where a reader who got this far wants to act: on contact.
function renderContact(data: PortfolioData, icon: IconResolver): string {
  const socials = data.contact.socials ?? {};
  const main = HERO_SOCIALS[0] ?? '';
  const profiles = Object.entries(socials)
    .map(([label, url]) => {
      const svg = profileLogo(icon, label);
      return `<li><a ${external(url)}>${svg ? `<span class="profile-logo">${svg}</span>` : ''}<span>${escapeHtml(label)}</span>${NEW_TAB}</a></li>`;
    })
    .join('');

  return `<section class="section" id="contact" aria-labelledby="contact-title">
      <div class="closing">
        <h2 id="contact-title">Get in touch</h2>
        ${data.intros?.contact ? `<p>${escapeHtml(data.intros.contact)}</p>` : ''}
        ${socials[main] ? `<div class="actions">${button(profileLogo(icon, main), `Message me on ${main}`, socials[main], { primary: true })}</div>` : ''}
      </div>
      <ul class="cells profiles" id="social-list" role="list">${profiles}</ul>
    </section>`;
}

const SITE_URL = 'https://yashwant-das.github.io/';

// The preview card public/og.png comes from scripts/og-image.mjs.
function renderHead(data: PortfolioData): string {
  const title = `${data.name} · ${data.role}`;
  const description = data.description ?? data.statement;
  const image = `${SITE_URL}og.png`;
  const imageAlt = `${data.name}, ${data.role}`;
  const sameAs = Object.values(data.contact.socials ?? {});
  const person = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: data.name,
    jobTitle: data.role,
    url: SITE_URL,
    ...(data.avatar ? { image: `${SITE_URL}${data.avatar}` } : {}),
    sameAs,
  };

  return `<title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <link rel="canonical" href="${SITE_URL}" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${SITE_URL}" />
    <meta property="og:site_name" content="${escapeHtml(data.name)}" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:image" content="${image}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${escapeHtml(imageAlt)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <script type="application/ld+json">${JSON.stringify(person).replace(/</g, '\\u003c')}</script>`;
}

export function renderPage(data: PortfolioData, icon: IconResolver): RenderedPage {
  const hasContent: Record<SectionId, boolean> = {
    diagram: data.diagram !== undefined,
    work: (data.projects ?? []).some((p) => !p.disabled),
    models: (data.models ?? []).some((m) => !m.disabled),
    brands: brandsOf(data).length > 0,
    toolbox: (data.toolbox?.items ?? []).some((t) => !t.disabled),
    writing: (data.articles ?? []).some((a) => !a.disabled),
    contact: Object.keys(data.contact.socials ?? {}).length > 0,
  };
  const visible = new Set(
    (Object.keys(hasContent) as SectionId[]).filter((id) => isVisible(data, id, hasContent[id]))
  );

  const sections = [
    renderHero(data, visible, icon),
    visible.has('work') ? renderWork(data, icon) : '',
    visible.has('models') ? renderModels(data, icon) : '',
    visible.has('brands') ? renderBrands(data, icon) : '',
    visible.has('toolbox') ? renderStack(data) : '',
    visible.has('writing') ? renderWriting(data, icon) : '',
    visible.has('contact') ? renderContact(data, icon) : '',
  ].filter(Boolean);

  const body = `<div class="cap" aria-hidden="true"></div>
<div class="page">
  ${renderSidebar(data, visible)}
  <div class="sheet">
    <div class="sections">
      <div class="stripe" aria-hidden="true"><span></span><span></span><span></span></div>
      <main id="main">
      ${sections.join('\n\n      ')}
      </main>
      <footer><p class="small-print">© ${new Date().getFullYear()} ${escapeHtml(data.name)}</p></footer>
    </div>
  </div>
</div>`;

  return { head: renderHead(data), body };
}
