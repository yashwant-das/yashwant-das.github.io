// Build-time only (imported from vite.config.ts, never from the browser bundle).
// Resolves an icon name from content.json to inline SVG markup that paints in
// currentColor, so every logo follows the theme's text colour.
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as simpleIcons from 'simple-icons';

interface SimpleIcon {
  slug: string;
  path: string;
}

const CUSTOM_DIR = fileURLToPath(new URL('./icons/', import.meta.url));

const bySlug = new Map<string, SimpleIcon>();
for (const value of Object.values(simpleIcons) as unknown[]) {
  if (value && typeof value === 'object' && 'slug' in value && 'path' in value) {
    const icon = value as SimpleIcon;
    bySlug.set(icon.slug, icon);
  }
}

const cache = new Map<string, string | null>();

export function resolveIcon(name: string | undefined): string | null {
  if (!name) return null;
  if (cache.has(name)) return cache.get(name) ?? null;

  let svg: string | null = null;
  const customPath = `${CUSTOM_DIR}${name}.svg`;
  if (existsSync(customPath)) {
    svg = readFileSync(customPath, 'utf8')
      .replace(/<\?xml[^>]*>/g, '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .trim();
  } else {
    const icon = bySlug.get(name);
    if (icon) {
      svg = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="${icon.path}"/></svg>`;
    }
  }

  if (!svg) {
    console.warn(`[icons] No logo found for "${name}"; rendering the text fallback.`);
  }
  cache.set(name, svg);
  return svg;
}
