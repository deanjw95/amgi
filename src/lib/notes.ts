import type { Note } from './types';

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

type Draft = Omit<Note, 'id' | 'createdAt' | 'updatedAt'>;

const CH1 = { subject: '통신', chapter: 'Ch1 신호와 시스템', lecture: 1, source: 'seed' } as const;

/** Starter cards for 통신 1강 (signals, Euler's formula), written fresh for this app. */
export const SEED_LECTURE1: Draft[] = [
  { ...CH1, type: 'concept', prompt: '통신에서 말하는 "신호"란?', answer: '정보를 실어 나르는 파형. 시간에 따라 값이 변하는 전압·전류 같은 양이다.' },
  { ...CH1, type: 'concept', prompt: '아날로그 신호와 디지털 신호는 무엇으로 구분할까?', answer: '파형 모양이 아니라 원래 정보(원정보)로 구분한다. 원정보가 연속적인 값이면 아날로그, 셀 수 있는 값(0·1 등)이면 디지털.' },
  { ...CH1, type: 'concept', prompt: '에너지 신호와 전력 신호는 어떻게 구분할까?', answer: '에너지 E가 유한하면 에너지 신호(이때 평균 전력 P = 0).\n평균 전력 P가 유한하면 전력 신호(이때 E = ∞).\n둘 다 아닌 신호도 있다.', reading: 'E 에너지 · P 평균 전력 · ∞ 무한대' },
  { ...CH1, type: 'concept', prompt: '주기 신호와 짧게 끝나는 펄스는 각각 에너지 신호일까, 전력 신호일까?', answer: '주기 신호는 끝없이 반복되니 전력 신호, 유한한 시간만 존재하는 펄스는 에너지 신호.' },
  { ...CH1, type: 'formula', prompt: '주파수와 주기', tex: 'f = \\frac{1}{[[T]]}', answer: 'f 주파수 [Hz], T 주기 [s]. 1초에 몇 번 반복하는지 = 1 / 한 번 도는 데 걸리는 시간.' },
  { ...CH1, type: 'formula', prompt: '각주파수', tex: '\\omega = [[2\\pi]] [[f]]', answer: 'ω 각주파수 [rad/s], f 주파수 [Hz]. 한 바퀴가 2π 라디안이라 1초에 f바퀴면 2πf 라디안.', reading: 'ω = 오메가' },
  { ...CH1, type: 'formula', prompt: '오일러 공식', tex: 'e^{j\\theta} = [[\\cos\\theta]] + [[j\\sin\\theta]]', answer: '크기 1인 복소수를 각 θ로 돌린 점. 실수부가 cos, 허수부가 sin.', reading: 'e^(jθ) = 이 의 제이 세타' },
  { ...CH1, type: 'formula', prompt: 'cos의 지수 표현', tex: '\\cos\\theta = \\frac{e^{j\\theta} + [[e^{-j\\theta}]]}{[[2]]}', answer: '오일러 공식 두 개(θ와 −θ)를 더하면 허수부가 지워진다.' },
  { ...CH1, type: 'formula', prompt: 'sin의 지수 표현', tex: '\\sin\\theta = \\frac{e^{j\\theta} - [[e^{-j\\theta}]]}{[[2j]]}', answer: '두 식을 빼면 실수부가 지워진다. 분모가 2가 아니라 2j인 것이 자주 틀리는 곳.' },
  { ...CH1, type: 'concept', prompt: '통신·전기에서 허수 단위를 i 대신 j로 쓰는 이유는?', answer: 'i는 전류 기호로 이미 쓰고 있어서. j² = −1.' },
  { ...CH1, type: 'concept', prompt: '페이저(phasor)란?', answer: '정현파 A cos(ωt + φ)에서 모두 같은 ω는 빼고, 크기 A와 위상 φ만 복소수 A e^(jφ)로 나타낸 것.', reading: 'φ = 파이 (위상)' },
  { ...CH1, type: 'formula', prompt: '신호의 에너지', tex: 'E = \\int_{-\\infty}^{\\infty} [[|x(t)|^2]] \\, dt', answer: '|x(t)|²를 모든 시간에 걸쳐 적분한 넓이. 유한하면 에너지 신호.' },
];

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
