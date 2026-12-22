// Renders public/favicon.svg to the PNG icons Safari and iOS need: Safari
// ignores SVG favicons and shows a monogram of the title instead.
// Run after changing the mark: node scripts/favicons.mjs
import fs from 'fs';
import { chromium } from '@playwright/test';

const mark = fs.readFileSync('public/favicon.svg', 'utf8');
const icons = [
  { file: 'public/favicon.png', size: 64, padding: 0 },
  // iOS rounds the corners itself, so the blue runs to the edges around the letters.
  { file: 'public/apple-touch-icon.png', size: 180, padding: 18 },
];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const { file, size, padding } of icons) {
  await page.setContent(
    `<style>html,body{margin:0;background:transparent}div{box-sizing:border-box;width:${size}px;height:${size}px;padding:${padding}px;${padding ? 'background:#155dfc' : ''}}svg{display:block}</style><div>${mark}</div>`
  );
  await page.locator('div').screenshot({ path: file, omitBackground: true });
  console.log(`Wrote ${file}`);
}
await browser.close();
