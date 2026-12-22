// Renders public/og.png, the 1200 x 630 card LinkedIn, Slack and X show when
// the site's link is shared. It is set like the hero: the ruled sheet, the
// colour bar, the headline in serif and the role and statement in grey.
// Run after changing the name, role, location, headline, statement or avatar:
//   node scripts/og-image.mjs
import fs from 'fs';
import { chromium } from '@playwright/test';

const content = JSON.parse(fs.readFileSync('data/content.json', 'utf8'));
const base64 = (path) => fs.readFileSync(path).toString('base64');
const face = (family, file, style = 'normal') =>
  `@font-face { font-family: '${family}'; font-style: ${style}; src: url(data:font/woff2;base64,${base64(
    `node_modules/@fontsource/${file}.woff2`
  )}) format('woff2'); }`;
const quattro = 'ia-writer-quattro/files/ia-writer-quattro-latin-400';

const escape = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const role = content.location
  ? `${content.role} in ${content.location.replace(/ /g, '\u00a0')}`
  : content.role;
const host = 'yashwant-das.github.io';

// The colours are the light theme's tokens from css/style.css.
const html = `<!doctype html><meta charset="utf-8"><style>
  ${face('Heading', 'ibm-plex-serif/files/ibm-plex-serif-latin-400-normal')} ${face('Body', `${quattro}-normal`)} ${face('Body', `${quattro}-italic`, 'italic')}
  html, body, h1, p { margin: 0; }
  .card { box-sizing: border-box; width: 1200px; height: 630px; padding: 32px; background: #fbf8f8;
    color: #212427; font: 24px/1.5 'Body'; letter-spacing: -0.02em; }
  .sheet { box-sizing: border-box; height: 100%; display: flex; flex-direction: column;
    border: 1px solid #ced1d3; background: #fafcfd; }
  .bar { height: 10px; background: linear-gradient(90deg, #d5442c 37.5%, #2b2e31 0 62.5%, #5171d7 0); }
  .hero { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 24px;
    padding: 0 80px; text-align: center; }
  .role { color: #585b5e; font-size: 24px; font-style: italic; }
  h1 { font: 400 84px/1.15 'Heading'; letter-spacing: -0.02em; }
  .statement { color: #585b5e; font-size: 26px; text-wrap: balance; }
  .foot { display: flex; align-items: center; gap: 18px; padding: 20px 28px;
    border-top: 1px solid #ced1d3; color: #585b5e; font-size: 22px; }
  .foot img { width: 56px; height: 56px; }
  .foot b { flex: 1; color: #212427; font: 400 30px 'Heading'; letter-spacing: 0; }
</style>
<div class="card"><div class="sheet">
  <div class="bar"></div>
  <div class="hero">
    <p class="role">${escape(role)}</p>
    <h1>${escape(content.headline)}</h1>
    <p class="statement">${escape(content.statement)}</p>
  </div>
  <div class="foot">${
    content.avatar
      ? `<img src="data:image/webp;base64,${base64(`public/${content.avatar}`)}" alt="">`
      : ''
  }<b>${escape(content.name)}</b>${escape(host)}</div>
</div></div>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate('document.fonts.ready');
await page.locator('.card').screenshot({ path: 'public/og.png' });
await browser.close();
console.log('Wrote public/og.png');
