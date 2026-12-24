// 공식 단계별 암기: the hints are taken away one step at a time, from the whole formula to an empty page.
import { shuffle } from './quiz';
import type { Drill, Rng } from './drills';
import { parseCloze } from './notes';
import { deckOf, type Note, type NoteDeck } from './types';

/** The step a formula is waiting at. 5 = also written on an empty page. */
export type Step = 1 | 2 | 3 | 4 | 5;
export const STEP_NAMES: Record<Step, string> = { 1: '보고 이해하기', 2: '빈칸 채우기', 3: '이름만 보고 쓰기', 4: '백지에 쓰기', 5: '다 외움' };

export interface FormulaStat {
  step: Step;
  /** Times asked. Also picks which blank to hide, so each try hides another one. */
  n: number;
  at: number;
}
/** By note id. Kept apart from the FSRS cards, like the 대입 문제 results. */
export type FormulaStats = Record<string, FormulaStat>;

export const stepOf = (stats: FormulaStats, id: string): Step => stats[id]?.step ?? 1;

/** What to ask in a session: 4 and 5 are asked on the 백지 page, so here they fall back to writing from the name. */
export function askStep(stats: FormulaStats, note: Pick<Note, 'id' | 'tex'>): 1 | 2 | 3 {
  const s = Math.min(3, stepOf(stats, note.id)) as 1 | 2 | 3;
  return s === 2 && !parseCloze(note.tex ?? '').blanks.length ? 3 : s; // nothing to blank out
}

/** After a session question at step `asked`: right goes one step up, a miss one step down but not back to just looking. */
export function afterAsk(stats: FormulaStats, id: string, asked: 1 | 2 | 3, ok: boolean, at: number): FormulaStats {
  const cur = stats[id];
  const up = Math.max(asked + 1, cur?.step ?? 1) as Step;
  return { ...stats, [id]: { step: ok ? up : 2, n: (cur?.n ?? 0) + 1, at } };
}

/** After a 백지 page. With the names shown it was only step 3, so nothing gets past 4. */
export function afterBlankPage(stats: FormulaStats, ids: string[], written: Set<string>, namesShown: boolean, at: number): FormulaStats {
  const next = { ...stats };
  for (const id of ids) {
    const cur = stepOf(stats, id);
    const step = written.has(id) ? (namesShown ? (Math.max(4, cur) as Step) : 5) : (Math.min(3, cur) as Step);
    next[id] = { step, n: (stats[id]?.n ?? 0) + 1, at };
  }
  return next;
}

/** The formulas of one lecture, in the order they were added. */
export interface FormulaGroup {
  key: string;
  label: string;
  lecture?: number;
  subject: Note['subject'];
  notes: Note[];
}

export function formulaGroups(notes: Note[], deck: NoteDeck): FormulaGroup[] {
  const m = new Map<string, FormulaGroup>();
  for (const n of notes) {
    if (n.type !== 'formula' || !n.tex || deckOf(n.subject) !== deck) continue;
    const key = `${n.subject}|${n.lecture ?? ''}`;
    const label = `${n.subject === '무선' ? '무선 ' : ''}${n.lecture ? `${n.lecture}강` : '강의 없음'}`;
    if (!m.has(key)) m.set(key, { key, label, lecture: n.lecture, subject: n.subject, notes: [] });
    m.get(key)!.notes.push(n);
  }
  return [...m.values()].sort((a, b) => Number(a.subject === '무선') - Number(b.subject === '무선') || (a.lecture ?? Infinity) - (b.lecture ?? Infinity));
}

/** A few formulas for one session: the ones already begun first, then new ones in lecture order. */
export function pickFormulas(notes: Note[], stats: FormulaStats, count: number): Note[] {
  const open = notes.filter((n) => stepOf(stats, n.id) <= 3);
  return [...open.filter((n) => stats[n.id]), ...open.filter((n) => !stats[n.id])].slice(0, count);
}

/** The whole formula without blanks. A blank that starts with + or - stays bare, so KaTeX keeps the space around the sign. */
export const wholeTex = (tex = '') => {
  const { parts } = parseCloze(tex);
  return parts.map((p, i) => (!p.blank ? p.text : /^\s*[-+]/.test(p.text) && !/[\^_]\s*$/.test(parts[i - 1]?.text ?? '') ? ` ${p.text} ` : `{${p.text}}`)).join('');
};

/** Formulas (by 대입 문제 id) that solve each other's problems: never offered together, or two answers would be right. */
const OVERLAPS = [
  ['freq-period', 'angular-freq', 'harmonic'],
  ['angular-freq', 'omega-t'],
  ['power', 'cos-square'],
  ['power', 'fs-a0'],
  ['fs-read', 'fs-a0', 'fs-an'],
  ['euler', 'cos-sin-exp'],
  ['euler', 'phasor'],
  ['energy', 'cos-square'],
  ['ft-zero', 'pair-rect'],
  ['pair-rect', 'rect-null'],
  ['rect-null', 'sinc-value'],
  ['pair-const', 'freq-shift'],
  ['pair-const', 'pair-step'],
];
const overlap = (a: string, b: string) => OVERLAPS.some((g) => g.includes(a) && g.includes(b));

/** "이런 문제면 이 공식": the right formula and up to three others to choose from, same lecture first. */
export function formulaChoices(drill: Drill, all: Drill[], r: Rng = Math.random): Drill[] {
  const others = shuffle(all.filter((d) => d.id !== drill.id && !overlap(d.id, drill.id)), r).sort((a, b) => Number(b.lecture === drill.lecture) - Number(a.lecture === drill.lecture));
  return shuffle([drill, ...others.slice(0, 3)], r);
}
