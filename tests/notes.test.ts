import { describe, expect, it } from 'vitest';
import katex from 'katex';
import { blankIndex, clozeTex, parseCloze, SEED_LECTURE1 } from '../src/lib/notes';

describe('formula blanks', () => {
  const c = parseCloze('B = 2([[\\Delta f]] + [[f_m]])');

  it('finds each [[ ]] blank', () => {
    expect(c.blanks).toEqual(['\\Delta f', 'f_m']);
    expect(c.parts.map((p) => p.blank)).toEqual([false, true, false, true, false]);
  });

  it('hides a different blank on each review', () => {
    expect([0, 1, 2, 3].map((r) => blankIndex(c, r))).toEqual([0, 1, 0, 1]);
    expect(blankIndex(parseCloze('E = mc^2'), 3)).toBe(-1);
  });

  it('boxes only the chosen blank and shows it once revealed', () => {
    expect(clozeTex(c, 1, false)).toBe('B = 2({\\Delta f} + \\boxed{\\;?\\;})');
    expect(clozeTex(c, 1, true)).toBe('B = 2({\\Delta f} + \\underline{f_m})');
    expect(clozeTex(c, -1, true)).toBe('B = 2(\\underline{\\Delta f} + \\underline{f_m})');
  });

  it('starter formulas all render in KaTeX, hidden and revealed', () => {
    for (const n of SEED_LECTURE1.filter((x) => x.type === 'formula')) {
      const cl = parseCloze(n.tex!);
      expect(cl.blanks.length, n.prompt).toBeGreaterThan(0);
      for (let i = 0; i < cl.blanks.length; i++) {
        for (const shown of [false, true]) expect(() => katex.renderToString(clozeTex(cl, i, shown), { throwOnError: true }), n.prompt).not.toThrow();
      }
    }
  });
});
