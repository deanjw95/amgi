import { describe, expect, it } from 'vitest';
import { resolveTheme } from '../src/lib/theme';

describe('theme', () => {
  it('follows the device only on auto', () => {
    expect([resolveTheme('auto', true), resolveTheme('auto', false)]).toEqual(['dark', 'light']);
    expect([resolveTheme('light', true), resolveTheme('dark', false)]).toEqual(['light', 'dark']);
  });
});
