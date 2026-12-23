import { NOTE_DECKS, deckOf, type Note, type NoteDeck } from './types';

/** A formula's TeX split into plain parts and blanks: 'B = 2([[\Delta f]] + [[f_m]])'. */
export interface Cloze {
  parts: { text: string; blank: boolean }[];
  blanks: string[];
}

export function parseCloze(tex: string): Cloze {
  const parts: Cloze['parts'] = [];
  const blanks: string[] = [];
  const re = /\[\[(.+?)\]\]/g;
  let last = 0;
  for (let m = re.exec(tex); m; m = re.exec(tex)) {
    if (m.index > last) parts.push({ text: tex.slice(last, m.index), blank: false });
    parts.push({ text: m[1], blank: true });
    blanks.push(m[1]);
    last = m.index + m[0].length;
  }
  if (last < tex.length) parts.push({ text: tex.slice(last), blank: false });
  return { parts, blanks };
}

/** Which blank to hide this time: a different one on each review, so the whole formula gets asked. */
export function blankIndex(cloze: Cloze, reps: number) {
  return cloze.blanks.length ? reps % cloze.blanks.length : -1;
}

/**
 * TeX to show: the chosen blank as a box (hidden) or marked (revealed), the rest as written.
 * hide = -1 shows every blank marked, for the edit preview and the card list.
 */
export function clozeTex(cloze: Cloze, hide: number, revealed: boolean) {
  let i = -1;
  return cloze.parts
    .map((p) => {
      if (!p.blank) return p.text;
      i++;
      if (i !== hide && hide !== -1) return `{${p.text}}`;
      return revealed || hide === -1 ? `\\underline{${p.text}}` : '\\boxed{\\;?\\;}';
    })
    .join('');
}

/** "통신 · Ch1 신호와 시스템 · 1강" */
export const noteTag = (n: Pick<Note, 'subject' | 'chapter' | 'lecture'>) =>
  [n.subject, n.chapter.trim(), n.lecture ? `${n.lecture}강` : ''].filter(Boolean).join(' · ');

/** An existing card that asks the same thing as this draft (same prompt, or same formula whatever is blanked). */
export function similarNote(draft: Note, notes: Note[]) {
  const plain = (x?: string) => (x ?? '').replace(/\[\[|\]\]|[\s{}?.,"'“”]/g, '');
  return notes.find((n) => n.id !== draft.id && (plain(n.prompt) === plain(draft.prompt) || (!!draft.tex && plain(n.tex) === plain(draft.tex))));
}

/** Sort key for lists: subject order, then chapter, then lecture, then when added. */
export function compareNotes(a: Note, b: Note) {
  const order = ['통신', '무선', '전자'];
  return (
    order.indexOf(a.subject) - order.indexOf(b.subject) ||
    a.chapter.localeCompare(b.chapter, 'ko', { numeric: true }) ||
    (a.lecture ?? 0) - (b.lecture ?? 0) ||
    a.createdAt - b.createdAt
  );
}

/** New cards for today: up to `perDay` in each deck, less the ones already started there today. */
export function pickNewNotes(notes: Note[], started: (id: string) => boolean, startedToday: (id: string) => boolean, perDay: number) {
  return (Object.keys(NOTE_DECKS) as NoteDeck[]).flatMap((deck) => {
    const mine = notes.filter((n) => deckOf(n.subject) === deck);
    const used = mine.filter((n) => startedToday(n.id)).length;
    return mine.filter((n) => !started(n.id)).slice(0, Math.max(0, perDay - used));
  });
}
