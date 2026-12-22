import { handleError } from './utils.ts';

// The theme switch offers light, dark and system. System is the default and
// follows the device; a light or dark choice is remembered, and the inline
// script in index.html applies it before first paint.
type Theme = 'light' | 'dark';
type Choice = Theme | 'system';

const STORAGE_KEY = 'yd-theme';

const root = document.documentElement;
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

function savedChoice(): Choice {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === 'light' || value === 'dark' ? value : 'system';
  } catch {
    return 'system';
  }
}

function saveChoice(choice: Choice) {
  try {
    if (choice === 'system') localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, choice);
  } catch (err) {
    handleError(err, 'Failed to save theme preference');
  }
}

function applyChoice(choice: Choice) {
  root.dataset.theme = choice === 'system' ? (systemDark.matches ? 'dark' : 'light') : choice;
  const canvas = getComputedStyle(root).getPropertyValue('--canvas').trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', canvas);
  document.querySelectorAll<HTMLElement>('[data-theme-choice]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.themeChoice === choice));
  });
}

export function initTheme() {
  let choice = savedChoice();
  applyChoice(choice);

  systemDark.addEventListener('change', () => applyChoice(choice));

  document.querySelectorAll<HTMLElement>('[data-theme-choice]').forEach((button) => {
    button.addEventListener('click', () => {
      choice = button.dataset.themeChoice as Choice;
      applyChoice(choice);
      saveChoice(choice);
    });
  });
}
