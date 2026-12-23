import { describe, expect, it } from 'vitest';
import { blankIndex, clozeTex, parseCloze, pickNewNotes, similarNote } from '../src/lib/notes';
import type { Note } from '../src/lib/types';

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

  it('notices a draft that repeats a card already kept', () => {
    const note = (id: string, prompt: string, tex?: string) => ({ id, prompt, tex }) as Note;
    const kept = [note('n:1', '오일러 공식', 'e^{j\\theta} = [[\\cos\\theta]] + j\\sin\\theta'), note('n:2', '신호란?')];
    expect(similarNote(note('n:d1', '오일러', 'e^{j\\theta} = \\cos\\theta + [[j\\sin\\theta]]'), kept)?.id).toBe('n:1');
    expect(similarNote(note('n:d2', '"신호"란'), kept)?.id).toBe('n:2');
    expect(similarNote(note('n:d3', '페이저란?'), kept)).toBeUndefined();
  });
});

describe('new cards a day', () => {
  it('are counted apart for 통신 and 전자', () => {
    const make = (subject: Note['subject'], n: number) => Array.from({ length: n }, (_, i) => ({ id: `n:${subject}-${i}`, subject }) as Note);
    const notes = [...make('통신', 4), ...make('무선', 1), ...make('전자', 4)];
    const done = new Set(['n:통신-0', 'n:통신-1']);
    const ids = pickNewNotes(notes, (id) => done.has(id), (id) => done.has(id), 3).map((n) => n.id);
    expect(ids).toEqual(['n:통신-2', 'n:전자-0', 'n:전자-1', 'n:전자-2']);
  });
});
