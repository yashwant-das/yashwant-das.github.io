import { initTheme } from './theme.ts';

// The page is rendered to static HTML at build time (see vite.config.ts); this
// script only adds the few behaviours that need JavaScript.

// On a small window the section links and theme switch sit behind a menu
// button. Following a link, pressing Escape or clicking elsewhere closes it.
function initMenu() {
  const sidebar = document.getElementById('sidebar');
  const button = document.getElementById('menu-button');
  if (!sidebar || !button) return;

  const isOpen = () => button.getAttribute('aria-expanded') === 'true';
  const setOpen = (open: boolean) => button.setAttribute('aria-expanded', String(open));

  button.addEventListener('click', () => setOpen(!isOpen()));
  document.getElementById('site-nav')?.addEventListener('click', (event) => {
    if ((event.target as Element).closest('a')) setOpen(false);
  });
  document.addEventListener('click', (event) => {
    if (!sidebar.contains(event.target as Node)) setOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !isOpen()) return;
    setOpen(false);
    button.focus();
  });
}

// A line, in pixels, just under the top bar on every screen.
const READING_LINE = 160;

// Marks the nav link for the section being read: the last to start above the
// line. The last sections can't scroll up that far, so over the final windowful
// the line slides down to the bottom and passes each of them in turn.
function initActiveNav() {
  const links = document.querySelectorAll<HTMLAnchorElement>('#site-nav a[href^="#"]');
  const sections = [...document.querySelectorAll<HTMLElement>('main > section[id]')];
  if (links.length === 0 || sections.length === 0) return;

  // A section whose link was followed stays marked until the reader moves on.
  let followed: string | undefined;
  const follow = () => {
    followed = sections.find((section) => `#${section.id}` === window.location.hash)?.id;
    queue();
  };

  const update = () => {
    const height = window.innerHeight;
    const end = document.documentElement.scrollHeight - height;
    const reach = Math.min(height, end);
    const slide = reach > 0 ? Math.max(0, 1 - (end - window.scrollY) / reach) : 0;
    const line = READING_LINE + slide * (height - READING_LINE);
    const reading = sections.filter((s) => s.getBoundingClientRect().top <= line).at(-1);
    const current = followed ?? (reading ?? sections[0]!).id;
    links.forEach((link) => {
      if (link.hash === `#${current}`) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  };

  let queued = false;
  function queue() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      update();
    });
  }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  window.addEventListener('hashchange', follow);
  // Following the same link twice doesn't change the address.
  links.forEach((link) => {
    link.addEventListener('click', () => {
      followed = link.hash.slice(1);
      queue();
    });
  });
  for (const type of ['wheel', 'touchmove', 'keydown', 'pointerdown']) {
    window.addEventListener(type, () => (followed = undefined), { passive: true });
  }
  follow();
}

function init() {
  initTheme();
  initMenu();
  initActiveNav();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
