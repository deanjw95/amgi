import type { Card } from 'ts-fsrs';

/** One study item: a single meaning of a word. A word with three meanings is three entries. */
export interface Entry {
  id: string;
  word: string;
  pos: string;
  meaning: string;
  example: string;
  exampleKo?: string;
  /** 1..10 for the built-in days, 0 for words the user added. */
  day: number;
  source: 'base' | 'user' | 'ai';
  /** Times the learner tried to add this word again with a meaning already saved, i.e. had forgotten it. */
  encounters?: number;
  /** "word|meaning" as last checked by the Mac agent; a different value means check again. */
  checkedFor?: string;
  /** Common TOEIC word pair for the learner's meaning, e.g. "address a problem" / "문제를 해결하다". */
  collocation?: string;
  collocationKo?: string;
  /** Prompt version the collocation was made with (see COLLOC_V). */
  collocationV?: number;
  /** Same word family (form) and Part 7 paraphrases (synonym), from the Mac agent. */
  related?: { word: string; pos: string; meaning: string; kind: 'form' | 'synonym' }[];
  relatedV?: number;
  /** Spelling suggestions from the Mac agent, waiting for the learner to accept or dismiss. */
  check?: { word?: string; meaning?: string };
  createdAt: number;
  updatedAt: number;
}

/** FSRS card state for one entry, stored with dates as epoch ms. */
export interface CardRecord {
  id: string; // same as Entry.id
  due: number;
  stability: number;
  difficulty: number;
  scheduled_days: number;
  learning_steps: number;
  reps: number;
  lapses: number;
  state: number;
  last_review?: number;
  /** When this record last changed (review or sync), for newest-wins sync. */
  updatedAt?: number;
}

export type Grade = 1 | 2 | 3 | 4; // Again, Hard, Good, Easy

/** Append-only review history. Kept so the schedule can be replayed or the FSRS weights refit later. */
export interface ReviewLogRecord {
  id: string;
  entryId: string;
  grade: Grade;
  reviewedAt: number;
  durationMs: number;
  mode: 'card' | 'choice' | 'typing' | 'readd' | 'drill';
}

/** A card of the 통신 or 전자 deck: a concept question or a formula with blanks. Card and log ids are the note id. */
export interface Note {
  id: string; // 'n:<uuid>'
  type: 'concept' | 'formula';
  subject: Subject;
  /** e.g. 'Ch1 신호와 시스템' */
  chapter: string;
  lecture?: number;
  /** Concept: the question. Formula: its name, e.g. '카슨 법칙 (FM 대역폭)'. */
  prompt: string;
  /** Concept: the answer in the learner's own words. Formula: what the symbols mean, units, traps. */
  answer: string;
  /** Formula only: TeX where each part to hide is wrapped in [[ ]], e.g. B = 2([[\Delta f]] + [[f_m]]). */
  tex?: string;
  /** How to read the symbols aloud, e.g. 'ω₀t = 오메가 영 티'. */
  reading?: string;
  /** A line quoted from the lecture. */
  quote?: string;
  source: 'user' | 'ai' | 'seed';
  /** Drafted from a lecture PDF and waiting in 검토함: never studied or counted until the learner keeps it. */
  draft?: boolean;
  createdAt: number;
  updatedAt: number;
}

export const SUBJECTS = ['통신', '무선', '전자'] as const;
export type Subject = (typeof SUBJECTS)[number];

export type Deck = 'toeic' | 'telecom' | 'electronics';

/** Decks made of notes, and which subjects each one holds. */
export type NoteDeck = Exclude<Deck, 'toeic'>;
export const NOTE_DECKS: Record<NoteDeck, { label: string; subjects: readonly Subject[] }> = {
  telecom: { label: '통신', subjects: ['통신', '무선'] },
  electronics: { label: '전자', subjects: ['전자'] },
};
export const deckOf = (subject: Subject): NoteDeck => (subject === '전자' ? 'electronics' : 'telecom');

export interface Settings {
  newPerDay: number;
  /** New cards a day in each note deck (통신, 전자), counted apart from the TOEIC words. */
  noteNewPerDay: number;
  retention: number; // 0.85 .. 0.95
  quizLength: number;
  /** Pronunciation accent; TOEIC LC mixes US, UK, Australian and Canadian speakers. */
  accent: 'us' | 'uk' | 'au' | 'ca';
}

/** Shared with the Mac example agent through the 'settings/examples' sync row. */
export interface ExamplesStatus {
  requestedAt?: number;
  doneAt?: number;
  filled?: number;
  error?: string;
}

export const DEFAULT_SETTINGS: Settings = {
  newPerDay: 20,
  noteNewPerDay: 15,
  retention: 0.9,
  quizLength: 10,
  accent: 'us',
};

export type { Card };
