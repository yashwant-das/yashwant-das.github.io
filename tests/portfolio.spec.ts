import { readFileSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import type { PortfolioData } from '../src/types.ts';

// Assert against the content source, not copies of it, so editing content.json
// never breaks a test that is only checking that data reaches the page.
const content = JSON.parse(readFileSync('data/content.json', 'utf8')) as PortfolioData;

const clients = (content.brands?.items ?? []).filter((b) => !b.disabled && b.kind === 'client');
const tools = (content.toolbox?.items ?? []).filter((t) => !t.disabled);
const groups = (content.toolbox?.groups ?? []).filter((g) => tools.some((t) => t.group === g.id));
const projects = (content.projects ?? []).filter((p) => !p.disabled);
const models = (content.models ?? []).filter((m) => !m.disabled);
const articles = (content.articles ?? []).filter((a) => !a.disabled);
const socials = Object.entries(content.contact.socials ?? {});

const SECTIONS = ['top', 'work', 'models', 'brands', 'toolbox', 'writing', 'contact'];

// Small and large phones, tablets, both sides of the sidebar's breakpoint,
// laptop and wide desktop.
const RESPONSIVE_VIEWPORTS = [
  { name: 'narrowest phone', width: 320, height: 700 },
  { name: 'phone', width: 360, height: 800 },
  { name: 'large phone', width: 440, height: 956 },
  { name: 'tablet', width: 820, height: 1180 },
  { name: 'small laptop', width: 1024, height: 768 },
  { name: 'laptop', width: 1366, height: 768 },
  { name: 'wide', width: 1920, height: 1080 },
];

async function useTheme(page: Page, theme: 'light' | 'dark') {
  await page.addInitScript((t) => localStorage.setItem('yd-theme', t), theme);
}

test.describe('Portfolio', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('has a descriptive title', async ({ page }) => {
    await expect(page).toHaveTitle(`${content.name} · ${content.role}`);
  });

  test('renders the hero from content data', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(content.headline);
    await expect(page.locator('.hero-statement')).toHaveText(content.statement);
    await expect(page.locator('.hero-role')).toContainText(content.role);
    if (content.location) await expect(page.locator('.hero-role')).toContainText(content.location);
    await expect(page.locator('.brand')).toHaveText(content.name);
    await expect(page.locator('.brand #mark')).toBeVisible();
    await expect(page.locator('.hero .btn')).toHaveText([/LinkedIn/, /GitHub/]);
    // Buttons to a profile lead with its logo; those on cards end in an arrow.
    for (const btn of await page.locator('.btn').all()) {
      const onCard = await btn.evaluate((el) => el.closest('.card') !== null);
      await expect(btn.locator('svg:first-child')).toHaveCount(onCard ? 0 : 1);
      await expect(btn.locator('.arrow')).toHaveCount(onCard ? 1 : 0);
    }
  });

  // The drawing is hidden from screen readers, which read the same facts as lists.
  test('gives the diagram to screen readers as lists', async ({ page }) => {
    const d = content.diagram!;
    await expect(page.locator('#diagram-sources li')).toHaveText(d.sources.map((s) => s.name));
    await expect(page.locator('#diagram-steps li')).toHaveText(d.loop.steps);
    await expect(page.locator('#diagram-checks li')).toHaveText(d.checks.map((c) => c.name));
    await expect(page.locator('.diagram')).toContainText(d.outcome);
    for (const svg of await page.locator('.diagram svg').all()) {
      await expect(svg).toHaveAttribute('aria-hidden', 'true');
    }
  });

  for (const width of [320, 390, 465, 760, 1024, 1440]) {
    test(`draws the diagram in full at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate(() => document.fonts.ready);
      const d = content.diagram!;
      const drawing = page.locator('.diagram svg:visible');
      await expect(drawing).toHaveCount(1);
      // Every box has an icon, clear of its label and inside the box.
      const boxes = d.sources.length + d.checks.length;
      await expect(drawing.locator('.box .glyph')).toHaveCount(boxes);
      const cramped = await drawing.locator('.box').evaluateAll((els) =>
        els
          .filter((el) => {
            const [frame, icon, label] = ['rect', '.glyph', 'text'].map((s) =>
              el.querySelector(s)!.getBoundingClientRect()
            );
            return icon!.left < frame!.left + 3 || icon!.right > label!.left - 3;
          })
          .map((el) => el.textContent)
      );
      expect(cramped).toEqual([]);
      const words = (await drawing.locator('text').allTextContents()).join(' ');
      for (const label of [
        ...d.sources.map((s) => s.name),
        ...d.loop.steps,
        ...d.checks.map((c) => c.name),
        d.key.pass,
        d.key.bug,
        d.loop.label,
        d.loop.retry,
        d.outcome,
      ]) {
        expect(words).toContain(label);
      }

      // Every label keeps inside its box, clear of the other labels, and legible.
      const problems = await drawing.evaluate((svg) => {
        const found: string[] = [];
        const texts = [...svg.querySelectorAll('text')];
        const rects = texts.map((t) => t.getBoundingClientRect());
        const edge = svg.getBoundingClientRect();
        texts.forEach((t, i) => {
          const r = rects[i]!;
          const around = t.parentElement!.matches('.box, .frame-tag')
            ? t.parentElement!.querySelector('rect')!.getBoundingClientRect()
            : edge;
          if (r.left < around.left || r.right > around.right) found.push(`${t.textContent} spills`);
          const scale = edge.width / (svg as SVGSVGElement).viewBox.baseVal.width;
          const size = parseFloat(getComputedStyle(t).fontSize) * scale;
          if (size < 10) found.push(`${t.textContent} is too small`);
          if (size > 14) found.push(`${t.textContent} is larger than body text`);
          rects.slice(i + 1).forEach((o, k) => {
            const across = Math.min(r.right, o.right) - Math.max(r.left, o.left);
            const down = Math.min(r.bottom, o.bottom) - Math.max(r.top, o.top);
            if (across > 0 && down > 2)
              found.push(`${t.textContent} overlaps ${texts[i + 1 + k]!.textContent}`);
          });
        });
        return found;
      });
      expect(problems).toEqual([]);
    });
  }

  test('keeps the diagram still for reduced motion', async ({ page }) => {
    const flow = page.locator('.diagram-wide .flow').first();
    await expect(flow).toHaveCSS('animation-name', 'flow');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(flow).toHaveCSS('animation-name', 'none');
    await expect(page.locator('.diagram-wide .flights')).toBeHidden();
  });

  test('lets the sidebar nodes glow, but not for reduced motion', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const glow = page.locator('.branches .glow');
    await expect(glow.first()).toHaveCSS('animation-name', 'breathe, recolour');
    // Each node takes all three colours in turn, and only changes in the dark.
    const nodes = await glow.evaluateAll((circles) =>
      circles.map((circle) => {
        const [breathe, recolour] = circle.getAnimations() as [Animation, Animation];
        const pace = Number(breathe.effect!.getComputedTiming().duration);
        const { delay } = breathe.effect!.getComputedTiming();
        const look = (time: number) => {
          breathe.currentTime = recolour.currentTime = time;
          const { fill, opacity } = getComputedStyle(circle);
          return { fill, opacity: Number(opacity) };
        };
        const cycle = [1, 2, 3].map((n) => n * pace + delay!);
        return {
          colours: new Set(cycle.map((start) => look(start + pace * 0.13).fill)).size,
          steady: cycle.every(
            (start) => look(start + pace * 0.01).fill === look(start + pace * 0.25).fill
          ),
          dark: cycle.every((start) => look(start).opacity < 0.01),
        };
      })
    );
    expect(nodes.length).toBeGreaterThan(20);
    expect(nodes.filter((n) => n.colours !== 3 || !n.steady || !n.dark)).toEqual([]);
    // Beside the hero only, so nothing moves next to the text further down.
    await expect(page.locator('.glows')).toHaveCSS('visibility', 'visible');
    await page.locator('#toolbox').scrollIntoViewIfNeeded();
    await expect(page.locator('.glows')).toHaveCSS('visibility', 'hidden');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(glow.first()).toHaveCSS('animation-name', 'none');
    await expect(glow.first()).toHaveCSS('opacity', '0');
  });

  test('leaves room for Safari’s floating bars on small screens', async ({ page }) => {
    const strip = () => page.evaluate(() => getComputedStyle(document.body, '::after').content);
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await strip()).toBe('none');
    // Safari only extends a plain, fixed element up behind the clock.
    await expect(page.locator('.cap')).toHaveCSS('position', 'fixed');
    await expect(page.locator('.cap')).toHaveCSS('background-image', 'none');
    await page.setViewportSize({ width: 1440, height: 900 });
    expect(await strip()).toBe('""');
  });

  test('puts a node at every split in the sidebar branches', async ({ page }) => {
    const missing = await page.locator('.branches svg').evaluate((svg) => {
      const at = (el: Element) => `${el.getAttribute('cx')} ${el.getAttribute('cy')}`;
      const nodes = new Set([...svg.querySelectorAll('circle')].map(at));
      const splits = svg
        .querySelector('path')!
        .getAttribute('d')!
        .match(/M[\d.]+ [\d.]+(?=L)/g)!;
      return splits.map((split) => split.slice(1)).filter((split) => !nodes.has(split));
    });
    expect(missing).toEqual([]);
  });

  test('lines the mark up with the menu', async ({ page }) => {
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const offset = await page.evaluate(() => {
        const mark = document
          .querySelector('#mark .mark-plate:not(.near, .far)')!
          .getBoundingClientRect();
        const sidebar = document.getElementById('sidebar')!.getBoundingClientRect();
        const nav = getComputedStyle(document.getElementById('site-nav')!);
        return mark.left + mark.width / 2 - sidebar.left - parseFloat(nav.paddingLeft);
      });
      // The panel's 1px border sits outside the menu's padding.
      expect(Math.abs(offset - 1)).toBeLessThanOrEqual(1);
    }
  });

  // Flex items drop their leading and trailing spaces, so text sitting
  // directly in a flex link ("View" + " on GitHub") would run together.
  test('keeps the spaces in link labels', async ({ page }) => {
    const runTogether = await page.evaluate(() =>
      [...document.querySelectorAll('a, button')]
        .filter((el) => getComputedStyle(el).display.includes('flex'))
        .flatMap((el) =>
          [...el.childNodes].filter(
            (n) =>
              n.nodeType === Node.TEXT_NODE &&
              /\S/.test(n.textContent!) &&
              /^\s|\s$/.test(n.textContent!)
          )
        )
        .map((n) => n.parentElement!.textContent!.trim())
    );
    expect(runTogether).toEqual([]);
  });

  test('shows every section', async ({ page }) => {
    for (const id of SECTIONS) {
      await expect(page.locator(`#${id}`)).toBeVisible();
    }
  });

  test('does not render resume sections', async ({ page }) => {
    for (const id of ['experience', 'education', 'certifications', 'about']) {
      await expect(page.locator(`#${id}`)).toHaveCount(0);
    }
  });

  test('shows client logos at one height', async ({ page }) => {
    const tiles = page.locator('#brands li');
    await expect(tiles).toHaveCount(clients.length);
    for (const [i, brand] of clients.entries()) {
      // Logos carry an sr-only name; fallbacks show the name as text.
      await expect(tiles.nth(i)).toContainText(brand.name);
      if (brand.logo) await expect(tiles.nth(i).locator('svg')).toHaveCount(1);
    }
    const heights = await page
      .locator('#brands .brand-logo')
      .evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().height)));
    expect(new Set(heights).size).toBe(1);
  });

  test('lists every tool in the stack by group', async ({ page }) => {
    await expect(page.locator('#toolbox dt')).toHaveText(groups.map((g) => g.label));
    await expect(page.locator('#toolbox dd')).toHaveText(
      groups.map((g) =>
        tools
          .filter((t) => t.group === g.id)
          .map((t) => t.name)
          .join(', ')
      )
    );
  });

  test('lists selected work with results, stacks and external links', async ({ page }) => {
    const cards = page.locator('#work .card');
    await expect(cards).toHaveCount(projects.length);
    for (const [i, project] of projects.entries()) {
      const card = cards.nth(i);
      await expect(card.getByRole('heading')).toHaveText(project.title);
      await expect(card).toContainText(project.description);
      if (project.result) await expect(card.locator('.result')).toHaveText(project.result);
      if (project.stack) {
        await expect(card.locator('.card-stack')).toHaveText(project.stack.join(', '));
      }
      const link = card.getByRole('link');
      await expect(link).toHaveAttribute('href', project.code);
      await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
  });

  test('shows each model with its measured results', async ({ page }) => {
    const cards = page.locator('#models .card');
    await expect(cards).toHaveCount(models.length);
    for (const [i, model] of models.entries()) {
      const card = cards.nth(i);
      await expect(card.getByRole('link')).toHaveAttribute('href', model.url);
      await expect(card.getByRole('link')).toHaveAccessibleName(
        `View ${model.name} on Hugging Face (opens in a new tab)`
      );
      await expect(card.getByRole('heading')).toHaveText(model.title);
      await expect(card.locator('.model-name')).toHaveText(model.name);
      await expect(card.locator('dt')).toHaveText(model.measures.map((m) => m.label));
      const last = model.measures.at(-1)!;
      const gain = last.value - (model.measures.at(-2)?.value ?? last.value);
      await expect(card.locator('dd')).toHaveText(
        model.measures.map((m) =>
          m === last && gain > 0 ? `+${gain} points, to ${m.value}%` : `${m.value}%`
        )
      );
      // Each bar is as long as its number says.
      const shares = await card.locator('.track').evaluateAll((tracks) =>
        tracks.map((t) => {
          const bar = [...t.children].reduce((w, s) => w + s.getBoundingClientRect().width, 0);
          return (100 * bar) / t.clientWidth;
        })
      );
      for (const [j, m] of model.measures.entries()) {
        expect(Math.abs(shares[j]! - m.value)).toBeLessThan(0.5);
      }
    }
  });

  test('lists articles with external links', async ({ page }) => {
    const rows = page.locator('#writing .row');
    await expect(rows).toHaveCount(articles.length);
    for (const [i, article] of articles.entries()) {
      await expect(rows.nth(i)).toHaveAttribute('href', article.url);
      await expect(rows.nth(i)).toHaveAttribute('rel', 'noopener noreferrer');
      await expect(rows.nth(i)).toContainText(article.title);
    }
  });

  test('ends with contact: LinkedIn first, every profile, and no email', async ({ page }) => {
    await expect(page.locator('#contact .btn-primary')).toHaveText(/LinkedIn/);
    await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
    expect(await page.content()).not.toMatch(/[\w.+-]+@[\w-]+\.(com|in|org|net)\b/);
    await expect(page.locator('#social-list a')).toHaveCount(socials.length);
    for (const [label, url] of socials) {
      const link = page.locator(`#social-list a[href="${url}"]`);
      await expect(link).toContainText(label);
      await expect(link.locator('svg')).toBeVisible();
      await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
  });

  for (const height of [700, 900, 1173, 1400]) {
    test(`marks each nav link in turn while scrolling at ${height}px high`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height });
      const seen = await page.evaluate(async () => {
        const names: string[] = [];
        const frame = () => new Promise(requestAnimationFrame);
        const end = document.documentElement.scrollHeight - window.innerHeight;
        for (let y = 0; y < end + 20; y += 20) {
          window.scrollTo({ top: y, behavior: 'instant' });
          await frame();
          await frame();
          const name = document.querySelector('#site-nav a[aria-current]')!.textContent!;
          if (names.at(-1) !== name) names.push(name);
        }
        return names;
      });
      expect(seen).toEqual(await page.locator('#site-nav a').allTextContents());
    });
  }

  for (const height of [700, 900, 1400]) {
    test(`marks the nav link for the section in view at ${height}px high`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.setViewportSize({ width: 1440, height });
      const current = page.locator('#site-nav a[aria-current]');
      await expect(current).toHaveText('Home');
      for (const link of await page.locator('#site-nav a').all()) {
        await link.click();
        await expect(link).toHaveAttribute('aria-current', 'true');
        await expect(current).toHaveCount(1);
      }
    });
  }

  test('keeps the sidebar in view on a wide window', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(page.locator('#menu-button')).toBeHidden();
    await page.evaluate(() => window.scrollTo({ top: 2000, behavior: 'instant' }));
    await expect(page.locator('#site-nav')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.theme-switch')).toBeInViewport({ ratio: 1 });
  });

  test('reaches every menu item and the theme switch on a short window', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 320 });
    const last = page.locator('.theme-switch button').last();
    await last.scrollIntoViewIfNeeded();
    await expect(last).toBeInViewport({ ratio: 1 });
  });

  test('opens and closes the menu on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const button = page.locator('#menu-button');
    const nav = page.locator('#site-nav');
    await expect(nav).toBeHidden();

    await button.click();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(nav).toBeVisible();

    // Escape closes it and returns to the button.
    await page.keyboard.press('Escape');
    await expect(nav).toBeHidden();
    await expect(button).toBeFocused();

    // Following a link closes it, and the section lands clear of the bar.
    await button.click();
    await nav.getByRole('link', { name: 'Stack' }).click();
    await expect(nav).toBeHidden();
    await expect(page.locator('#toolbox-title')).toBeInViewport({ ratio: 1 });

    // A click elsewhere closes it too.
    await button.click();
    await page.mouse.click(195, 800);
    await expect(nav).toBeHidden();
  });

  test('keeps the section links reachable without JavaScript', async ({ browser, baseURL }) => {
    const context = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width: 390, height: 844 },
    });
    const page = await context.newPage();
    await page.goto(baseURL!);
    await expect(page.locator('#menu-button')).toBeHidden();
    await expect(page.locator('#site-nav a').last()).toBeVisible();
    await context.close();
  });

  test('describes the page for link previews', async ({ page }) => {
    const meta = (selector: string) => page.locator(selector).getAttribute('content');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /^https:\/\//);
    expect(await meta('meta[property="og:url"]')).toMatch(/^https:\/\//);
    expect(await meta('meta[name="twitter:card"]')).toBe('summary_large_image');
    const image = await meta('meta[property="og:image"]');
    expect(image).toMatch(/\/og\.png$/);
    // The card exists and is the 1200 x 630 the tags promise (PNG header).
    const png = readFileSync('public/og.png');
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
  });

  test('follows the system theme until one is chosen, and can go back', async ({ page }) => {
    const html = page.locator('html');
    const choice = (name: string) =>
      page.getByRole('group', { name: 'Theme' }).getByRole('button', { name });

    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(html).toHaveAttribute('data-theme', 'light');
    await expect(choice('System')).toHaveAttribute('aria-pressed', 'true');

    // A choice survives a reload, even against the system setting.
    await choice('Dark').click();
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await page.reload();
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await expect(choice('Dark')).toHaveAttribute('aria-pressed', 'true');
    await expect(choice('System')).toHaveAttribute('aria-pressed', 'false');

    await choice('System').click();
    await expect(html).toHaveAttribute('data-theme', 'light');
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(html).toHaveAttribute('data-theme', 'dark');
  });

  for (const theme of ['dark', 'light'] as const) {
    for (const width of [390, 1440]) {
      test(`has no detectable accessibility issues in ${theme} at ${width}px`, async ({ page }) => {
        await useTheme(page, theme);
        await page.setViewportSize({ width, height: 900 });
        await page.reload();
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        if (width < 1024) await page.locator('#menu-button').click();
        // Let the menu's colours finish fading before they are measured.
        // The diagram's never end, so those are left out.
        await page.evaluate(() =>
          Promise.all(
            document
              .getAnimations()
              .filter((a) => a.effect?.getComputedTiming().endTime !== Infinity)
              .map((a) => a.finished)
          )
        );
        const results = await new AxeBuilder({ page }).analyze();
        expect(results.violations).toEqual([]);
      });
    }
  }

  // Each repo link says which repo, and every link that opens a new tab says so.
  test('names links clearly for screen readers', async ({ page }) => {
    for (const p of projects) {
      const name = `View ${p.code.split('/').pop()} on GitHub (opens in a new tab)`;
      await expect(page.getByRole('link', { name, exact: true })).toHaveCount(1);
    }
    const names = await page
      .locator('a[target="_blank"]')
      .evaluateAll((links) => links.map((a) => a.textContent ?? ''));
    expect(names.every((n) => n.includes('(opens in a new tab)'))).toBe(true);
  });

  // Phones, a large phone in landscape, and a tablet: every size with the menu
  // behind its button.
  for (const width of [360, 393, 600, 820]) {
    test(`gives every link and button a 44px touch target at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 852 });
      await page.reload();
      // Apple's minimum. A tap 21px either side of a control's centre must still
      // land on it, which counts invisible hit areas as well as the visible box.
      const misses = (selector: string) =>
        page.locator(selector).evaluateAll(async (controls) => {
          const found: string[] = [];
          for (const el of controls.filter((c) => c.checkVisibility())) {
            el.scrollIntoView({ block: 'center', behavior: 'instant' });
            await new Promise((r) => requestAnimationFrame(r));
            const r = el.getBoundingClientRect();
            const [x, y] = [r.left + r.width / 2, r.top + r.height / 2];
            for (const [dx, dy] of [
              [0, -21],
              [0, 21],
              [-21, 0],
              [21, 0],
            ] as const) {
              const hit = document.elementFromPoint(x + dx, y + dy);
              if (hit && el.contains(hit)) continue;
              found.push(`${el.textContent || el.getAttribute('aria-label')} (${dx}, ${dy})`);
              break;
            }
          }
          return found;
        });
      expect(await misses('main :is(a, button)')).toEqual([]);
      // The open menu covers part of the page, so its controls are checked apart.
      await page.locator('#menu-button').click();
      expect(await misses('#sidebar :is(a, button)')).toEqual([]);
    });
  }

  for (const viewport of RESPONSIVE_VIEWPORTS) {
    test(`avoids horizontal overflow at ${viewport.name}`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.reload();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      expect(overflow).toBe(0);
    });
  }

  // WCAG 1.4.4: text at 200% must lose nothing.
  test('fits the page at 200% text size', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const cut = await page.evaluate(() => {
      const root = document.documentElement;
      const steps = ['display', 'title', 'heading', 'lead', 'base', 'button', 'label', 'nav'];
      for (const step of steps) {
        const token = `--text-${step}`;
        const px = parseFloat(getComputedStyle(root).getPropertyValue(token));
        root.style.setProperty(token, `${px * 2}px`);
      }
      const edge = document.querySelector('.sheet')!.getBoundingClientRect().right;
      return [...document.querySelectorAll('.sheet :is(h1, h2, h3, p, li, a, dt, dd)')]
        .filter((el) => el.getBoundingClientRect().right > edge + 0.5)
        .map((el) => el.textContent?.trim());
    });
    expect(cut).toEqual([]);
  });
});
