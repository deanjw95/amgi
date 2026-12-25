import { describe, expect, it } from 'vitest';
import { DRILLS } from '../src/lib/drills';
import { afterAsk, afterBlankPage, askStep, formulaChoices, formulaGroups, pickFormulas, stepOf, wholeTex, type FormulaStats } from '../src/lib/formulas';
import type { Note } from '../src/lib/types';

const note = (id: string, over: Partial<Note> = {}) => ({ id, type: 'formula', subject: '통신', lecture: 1, chapter: '', prompt: id, tex: 'f = \\frac{1}{[[T]]}', ...over }) as Note;
const at = (step: number) => ({ step, n: 1, at: 0 }) as FormulaStats[string];

describe('공식 steps', () => {
  it('climbs one step at a time and stops at 백지', () => {
    let s: FormulaStats = {};
    for (const asked of [1, 2, 3] as const) {
      expect(askStep(s, note('a'))).toBe(asked);
      s = afterAsk(s, 'a', asked, true, 1);
    }
    expect(stepOf(s, 'a')).toBe(4);
    expect(s.a.n).toBe(3);
  });

  it('a miss goes back to the blank, not to just looking', () => {
    expect(stepOf(afterAsk({ a: at(3) }, 'a', 3, false, 1), 'a')).toBe(2);
    expect(stepOf(afterAsk({ a: at(2) }, 'a', 2, false, 1), 'a')).toBe(2);
    expect(stepOf(afterAsk({ a: at(5) }, 'a', 3, false, 1), 'a')).toBe(2);
  });

  it('practising a finished formula keeps it finished', () => {
    expect(askStep({ a: at(5) }, note('a'))).toBe(3);
    expect(stepOf(afterAsk({ a: at(5) }, 'a', 3, true, 1), 'a')).toBe(5);
  });

  it('skips the blank step for a formula without [[ ]]', () => {
    expect(askStep({ a: at(2) }, note('a', { tex: 'E = mc^2' }))).toBe(3);
  });

  it('백지: written is done, missed goes back to 3, and seeing the names counts as step 3', () => {
    const s = { a: at(4), b: at(4), d: at(5) };
    const plain = afterBlankPage(s, ['a', 'b', 'c'], new Set(['a']), false, 1);
    expect(['a', 'b', 'c', 'd'].map((id) => stepOf(plain, id))).toEqual([5, 3, 1, 5]);
    const named = afterBlankPage(s, ['a', 'd'], new Set(['a', 'd']), true, 1);
    expect(['a', 'd'].map((id) => stepOf(named, id))).toEqual([4, 5]);
  });
});

describe('whole formula', () => {
  it('drops the blanks but keeps signs spaced and exponents together', () => {
    expect(wholeTex('a [[+]] b = [[2\\pi]] [[f]]')).toBe('a  +  b = {2\\pi} {f}');
    expect(wholeTex('x^[[-10]]')).toBe('x^{-10}');
  });
});

describe('공식 tab lists', () => {
  it('groups one deck by lecture, formulas only', () => {
    const notes = [note('b', { lecture: 10 }), note('a', { lecture: 2 }), note('c', { type: 'concept' }), note('e', { subject: '전자' }), note('w', { subject: '무선' }), note('x', { lecture: undefined })];
    expect(formulaGroups(notes, 'telecom').map((g) => g.label)).toEqual(['2강', '10강', '강의 없음', '무선 1강']);
    expect(formulaGroups(notes, 'electronics').map((g) => g.notes.map((n) => n.id))).toEqual([['e']]);
  });

  it('picks begun formulas first and leaves out the ones ready for 백지', () => {
    const notes = ['a', 'b', 'c', 'd'].map((id) => note(id));
    expect(pickFormulas(notes, { a: at(4), c: at(2) }).map((n) => n.id)).toEqual(['c', 'b', 'd']);
  });

  it('offers the right formula among four different ones', () => {
    for (const d of DRILLS) {
      const c = formulaChoices(d, DRILLS);
      expect(c).toContain(d);
      expect(new Set(c.map((x) => x.name)).size).toBe(4);
    }
  });
});
