import type { Deck } from './types';

/** 'auto' follows the device. Kept per device (not synced), so the phone can be dark while the Mac is light. */
export type Theme = 'auto' | 'light' | 'dark';

export const THEMES: { key: Theme; label: string }[] = [
  { key: 'light', label: '밝게' },
  { key: 'dark', label: '어둡게' },
  { key: 'auto', label: '기기 설정' },
];

const KEY = 'theme'; // also read by the small script in index.html, before the first paint
const BAR = {
  toeic: { light: '#F2F3F7', dark: '#0F1115' },
  telecom: { light: '#F6EEE4', dark: '#18110C' },
} as const;

export function readTheme(): Theme {
  const t = localStorage.getItem(KEY);
  return t === 'light' || t === 'dark' ? t : 'auto';
}

export const resolveTheme = (t: Theme, deviceDark: boolean) => (t === 'auto' ? (deviceDark ? 'dark' : 'light') : t);

/** Puts the current theme and deck on <html>, and matches the browser bar. */
export function applyTheme(deck: Deck = document.documentElement.dataset.deck === 'telecom' ? 'telecom' : 'toeic') {
  const shown = resolveTheme(readTheme(), matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.deck = deck;
  document.documentElement.dataset.theme = shown;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR[deck][shown]);
}

export function saveTheme(t: Theme) {
  localStorage.setItem(KEY, t);
  applyTheme();
}
