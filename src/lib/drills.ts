// 대입 문제: one small "put the numbers in" problem per formula, with new numbers every time.
// The answer is always computed here, never typed in. Text may hold inline TeX between $ signs.
import { shuffle } from './quiz';
import type { Note } from './types';

export type Rng = () => number;

export interface Choice {
  tex: string;
  /** Set when the choice is a plain number, so a typed answer can be compared with it. */
  num?: number;
  /** What the learner probably forgot when they land on this wrong answer. */
  why?: string;
}

export interface Problem {
  ask: string;
  answer: Choice;
  /** Exactly four, all different from each other and from the answer. */
  wrong: Choice[];
  /** Written after the answer: 'Hz', 'π rad/s'. */
  unit?: string;
  /** Worked solution, one line each. */
  steps: string[];
}

export interface Drill {
  id: string;
  lecture: number;
  name: string;
  /** The formula, shown with the solution. */
  tex: string;
  /** Keys of the cards ("n:통신-<lecture>-<key>") this practises. */
  cards: string[];
  make: (r: Rng) => Problem;
}

const R = String.raw;
const one = <T,>(r: Rng, list: readonly T[]): T => list[Math.floor(r() * list.length)];

/** Rounds away floating-point dust: 0.30000000000000004 -> 0.3 */
const tidy = (x: number) => Number(x.toPrecision(6));
export const numTex = (x: number) => String(tidy(x));
const same = (a: number, b: number) => Math.abs(a - b) <= 1e-6 * Math.max(1e-6, Math.abs(a), Math.abs(b));

/** A numeric problem. Wrong answers come from typical slips; repeats are dropped and the gaps filled with near misses. */
function num(ask: string, x: number, unit: string, slips: [number, string?][], steps: string[]): Problem {
  const wrong: Choice[] = [];
  const add = (v: number, why?: string) => {
    if (wrong.length < 4 && Number.isFinite(v) && !same(v, x) && !wrong.some((w) => same(w.num!, v))) wrong.push({ tex: numTex(v), num: tidy(v), why });
  };
  for (const [v, why] of slips) add(v, why);
  for (const v of x === 0 ? [1, 2, 3, 4] : [2 * x, x / 2, 4 * x, x / 4, 3 * x, 10 * x]) add(v);
  return { ask, answer: { tex: numTex(x), num: tidy(x) }, wrong, unit, steps };
}

/** A problem whose answer is an expression. */
const expr = (ask: string, answer: string, wrong: [string, string?][], steps: string[]): Problem => ({
  ask, answer: { tex: answer }, wrong: wrong.map(([tex, why]) => ({ tex, why })), steps,
});

/** Same, when the wrong answers are simply the rest of a fixed set. */
const fromPool = (ask: string, answer: string, pool: string[], steps: string[], why: Record<string, string> = {}) =>
  expr(ask, answer, pool.filter((p) => p !== answer).map((p) => [p, why[p]]), steps);

/** Coefficient in front of something: 1 is not written. */
const co = (k: number) => (k === 1 ? '' : String(k));

const PAIR = (k: string, f0: number, sign: '+' | '-') => R`${k}\big[\delta(f-${f0}) ${sign} \delta(f+${f0})\big]`;

export const DRILLS: Drill[] = [
  // ---- 1강
  {
    id: 'freq-period', lecture: 1, name: '주파수와 주기', tex: R`f = \frac{1}{T}`, cards: ['1-freq-period'],
    make(r) {
      const f = one(r, [5, 10, 20, 25, 40, 50, 100, 200, 250, 500]);
      const T = 1 / f, ms = 1000 / f;
      const kind = one(r, ['f', 'ms', 'T'] as const);
      if (kind === 'f') return num(`주기가 $T = ${numTex(T)}$초인 신호의 주파수는?`, f, 'Hz', [[T, '주기를 뒤집지 않았어요.'], [f * 10, '소수점 자리를 다시 세어 보세요.'], [f / 10, '소수점 자리를 다시 세어 보세요.'], [2 * f]], [R`$f = \dfrac{1}{T} = \dfrac{1}{${numTex(T)}} = ${f}$ Hz`]);
      if (kind === 'ms') return num(`주기가 $T = ${numTex(ms)}$ ms인 신호의 주파수는?`, f, 'Hz', [[f / 1000, 'ms를 초로 바꾸지 않았어요.'], [f * 10], [f / 10], [ms, '주기를 뒤집지 않았어요.']], [`$${numTex(ms)}$ ms $= ${numTex(T)}$초`, R`$f = \dfrac{1}{T} = \dfrac{1}{${numTex(T)}} = ${f}$ Hz`]);
      return num(`주파수가 $f = ${f}$ Hz인 신호의 주기는 몇 초일까?`, T, '초', [[f, '주파수를 뒤집지 않았어요.'], [T * 10, '소수점 자리를 다시 세어 보세요.'], [T / 10, '소수점 자리를 다시 세어 보세요.'], [2 * T]], [R`$T = \dfrac{1}{f} = \dfrac{1}{${f}} = ${numTex(T)}$초`]);
    },
  },
  {
    id: 'angular-freq', lecture: 1, name: '각주파수', tex: R`\omega = 2\pi f`, cards: ['1-angular-freq', '1-omega-t'],
    make(r) {
      const f = one(r, [10, 20, 25, 40, 50, 100, 200, 500]);
      const kind = one(r, ['w', 'cos', 'T'] as const);
      if (kind === 'w') return num(`$f = ${f}$ Hz일 때 각주파수 $\\omega$는?`, 2 * f, 'π rad/s', [[f, '2π에서 2를 빼먹었어요.'], [4 * f], [f / 2, '2로 나누지 말고 곱해야 해요.'], [3 * f]], [R`$\omega = 2\pi f = 2\pi \times ${f} = ${2 * f}\pi$ rad/s`]);
      if (kind === 'cos') return num(`$\\cos ${2 * f}\\pi t$의 주파수는?`, f, 'Hz', [[2 * f, '2π를 떼어 내야 하는데 π만 뗐어요.'], [f / 2], [4 * f, '2로 곱하지 말고 나눠야 해요.'], [1 / f, '이 값은 주기예요.']], [R`$\cos 2\pi f t$ 모양과 맞춰 보면 $2\pi f = ${2 * f}\pi$`, R`$f = \dfrac{${2 * f}\pi}{2\pi} = ${f}$ Hz`]);
      const T = 1 / f;
      return num(`주기가 $T = ${numTex(T)}$초일 때 각주파수 $\\omega$는?`, 2 * f, 'π rad/s', [[f, '2π에서 2를 빼먹었어요.'], [2 * T, '주기를 주파수로 먼저 뒤집어야 해요.'], [4 * f], [f / 2]], [R`$f = \dfrac{1}{T} = ${numTex(f)}$ Hz`, R`$\omega = 2\pi f = ${2 * f}\pi$ rad/s`]);
    },
  },
  {
    id: 'omega-t', lecture: 1, name: '지금까지 돈 각도', tex: R`\theta = \omega_0 t = 2\pi f_0 t`, cards: ['1-omega-t'],
    make(r) {
      const f = one(r, [10, 25, 50, 100]);
      const q = one(r, [1 / 8, 1 / 4, 1 / 2, 3 / 4]);
      const ms = (1000 * q) / f, deg = 360 * q;
      return num(`$f_0 = ${f}$ Hz로 도는 화살표가 $${numTex(ms)}$ ms 동안 돈 각도는?`, deg, '도', [[deg / 2, '한 바퀴는 π가 아니라 2π, 360도예요.'], [2 * deg], [360 - deg], [360]], [`돈 바퀴 수 $= f_0 t = ${f} \\times ${numTex(ms / 1000)} = ${numTex(q)}$바퀴`, `$360 \\times ${numTex(q)} = ${numTex(deg)}$도 $= ${numTex(2 * q)}\\pi$ 라디안`]);
    },
  },
  {
    id: 'energy', lecture: 1, name: '신호의 에너지', tex: R`E = \int_{-\infty}^{\infty} |f(t)|^2\,dt`, cards: ['1-energy'],
    make(r) {
      const A = one(r, [2, 3, 4, 5]);
      const w = one(r, [2, 3, 4, 5, 6].filter((x) => x !== A));
      return num(`높이가 $${A}$이고 $${w}$초 동안만 켜졌다 꺼지는 네모 신호의 에너지는?`, A * A * w, '', [[A * w, '높이를 제곱하지 않았어요.'], [A * A, '켜져 있던 시간을 곱하지 않았어요.'], [(A * w) ** 2, '높이만 제곱해야 해요.'], [A * w * w, '시간이 아니라 높이를 제곱해야 해요.']], [`켜져 있는 $${w}$초 동안 $|f(t)|^2 = ${A}^2 = ${A * A}$, 나머지는 0`, `$E = ${A * A} \\times ${w} = ${A * A * w}$`]);
    },
  },
  {
    id: 'power', lecture: 1, name: '평균 전력', tex: R`P = \lim_{T\to\infty} \frac{1}{T} \int_{-T/2}^{T/2} |f(t)|^2\,dt`, cards: ['1-power'],
    make(r) {
      const A = one(r, [2, 4, 6, 10]);
      const [T, on] = one(r, [[4, 1], [4, 2], [4, 3], [5, 2], [8, 2], [10, 5]] as const);
      return num(`주기 $${T}$초마다 $${on}$초는 높이 $${A}$, 나머지는 $0$인 신호가 계속 반복된다. 평균 전력은?`, (A * A * on) / T, '', [[(A * on) / T, '높이를 제곱하지 않았어요. 이 값은 그냥 평균이에요.'], [A * A * on, '주기로 나누지 않았어요. 이 값은 한 주기의 에너지예요.'], [A * A, '꺼져 있는 시간을 빼먹었어요.'], [(A * A * on) / T / 2]], [`한 주기 에너지 $= ${A}^2 \\times ${on} = ${A * A * on}$`, R`$P = \dfrac{${A * A * on}}{${T}} = ${numTex((A * A * on) / T)}$ (반복되니 한 주기만 평균 내면 된다)`]);
    },
  },
  {
    id: 'j', lecture: 1, name: '허수 단위 j', tex: R`j^2 = -1, \quad \frac{1}{j} = -j`, cards: ['1-j-square'],
    make(r) {
      if (one(r, [0, 1])) {
        const n = one(r, [3, 4, 5, 6, 7, 8]);
        const vals = ['1', 'j', '-1', '-j'];
        return fromPool(`$j^{${n}}$은?`, vals[n % 4], [...vals, `${n}j`], [`$j$를 곱할 때마다 90도씩: $1 \\to j \\to -1 \\to -j \\to 1$`, n < 4 ? `$j^{${n}} = j^2 \\cdot j = -j$` : `네 번이면 제자리라서 $j^{${n}} = j^{${n % 4}} = ${vals[n % 4]}$`], { [`${n}j`]: '거듭제곱은 곱하기가 아니라 반복해서 곱하는 거예요.' });
      }
      const k = one(r, [2, 3, 4, 5, 6]);
      return fromPool(R`$\dfrac{${k}}{j}$를 분모에 $j$가 없게 쓰면?`, `-${k}j`, [`-${k}j`, `${k}j`, `-${k}`, `${k}`, `-\\frac{j}{${k}}`], [`분모, 분자에 $j$를 곱하면 분모가 $j^2 = -1$`, R`$\dfrac{${k}}{j} = \dfrac{${k}j}{-1} = -${k}j$`], { [`${k}j`]: '1/j = −j라서 부호가 뒤집혀요.' });
    },
  },
  {
    id: 'euler', lecture: 1, name: '오일러 공식', tex: R`e^{\pm j\theta} = \cos\theta \pm j\sin\theta`, cards: ['1-euler', '1-euler-neg'],
    make(r) {
      const neg = one(r, [false, true]);
      const s = neg ? '-' : '';
      if (one(r, [0, 1])) {
        const [th, c, si, v] = one(r, [[R`\pi/2`, '0', '1', neg ? '-j' : 'j'], [R`\pi`, '-1', '0', '-1'], [R`3\pi/2`, '0', '-1', neg ? 'j' : '-j'], [R`2\pi`, '1', '0', '1']]);
        return fromPool(`$e^{${s}j${th}}$의 값은?`, v, ['1', '-1', 'j', '-j', '0'], [R`$\theta = ${th}$이면 $\cos\theta = ${c},\ \sin\theta = ${si}$`, R`$\cos\theta ${neg ? '-' : '+'} j\sin\theta = ${v}$`]);
      }
      // [angle, |cos|, sign of cos, sin]
      const [th, c, cs, si] = one(r, [[R`\pi/3`, R`\frac{1}{2}`, '', R`\frac{\sqrt3}{2}`], [R`\pi/6`, R`\frac{\sqrt3}{2}`, '', R`\frac{1}{2}`], [R`2\pi/3`, R`\frac{1}{2}`, '-', R`\frac{\sqrt3}{2}`]]);
      const flip = (x: string) => (x === '-' ? '' : '-');
      const [plus, minus] = neg ? ['-', '+'] : ['+', '-'];
      return expr(`$e^{${s}j${th}}$를 $a + jb$ 모양으로 쓰면?`, `${cs}${c} ${plus} j${si}`, [
        [`${cs}${c} ${minus} j${si}`, neg ? '지수가 마이너스면 sin의 부호가 바뀌어요.' : '지수가 플러스면 sin 앞도 플러스예요.'],
        [`${cs}${si} ${plus} j${c}`, 'cos과 sin의 자리가 바뀌었어요. j가 붙는 쪽이 sin이에요.'],
        [`${flip(cs)}${c} ${plus} j${si}`, 'cos의 부호를 다시 보세요.'],
        [`${flip(cs)}${si} ${plus} j${c}`, 'cos과 sin의 자리가 바뀌었어요. j가 붙는 쪽이 sin이에요.'],
      ], [R`$\cos(${th}) = ${cs}${c},\ \sin(${th}) = ${si}$`, R`$e^{${s}j\theta} = \cos\theta ${plus} j\sin\theta = ${cs}${c} ${plus} j${si}$`]);
    },
  },
  {
    id: 'cos-sin-exp', lecture: 1, name: 'cos·sin의 지수 표현', tex: R`\begin{aligned} \cos\theta &= \frac{e^{j\theta}+e^{-j\theta}}{2} \\ \sin\theta &= \frac{e^{j\theta}-e^{-j\theta}}{2j} \end{aligned}`, cards: ['1-cos-exp', '1-sin-exp'],
    make(r) {
      const cos = one(r, [true, false]);
      if (one(r, [0, 1])) {
        const A = one(r, [2, 4, 6, 8, 10]), h = A / 2;
        const e = (k: string, sg: string) => R`${k}\left(e^{j\omega_0 t} ${sg} e^{-j\omega_0 t}\right)`;
        const half = co(h), overJ = R`\frac{${h}}{j}`;
        const ans = cos ? e(half, '+') : e(overJ, '-');
        return fromPool(`$${A}\\${cos ? 'cos' : 'sin'}\\omega_0 t$를 지수로 쓰면?`, ans, [e(half, '+'), e(half, '-'), e(overJ, '-'), e(overJ, '+'), e(String(A), cos ? '+' : '-')], [
          cos ? R`$\cos$은 더하고 $2$로 나눈다` : R`$\sin$은 빼고 $2j$로 나눈다`,
          cos ? R`$\dfrac{${A}}{2} = ${h}$` : R`$\dfrac{${A}}{2j} = \dfrac{${h}}{j}$`,
        ], { [e(String(A), cos ? '+' : '-')]: cos ? '2로 나누지 않았어요.' : '2j로 나누지 않았어요.', ...(cos ? {} : { [e(half, '-')]: '분모가 2가 아니라 2j예요.' }) });
      }
      const k = one(r, [2, 3, 4, 5]);
      const pool = [R`${2 * k}\cos\omega_0 t`, R`${k}\cos\omega_0 t`, R`j${2 * k}\sin\omega_0 t`, R`${2 * k}\sin\omega_0 t`, R`j${k}\sin\omega_0 t`];
      return fromPool(R`$${k}e^{j\omega_0 t} ${cos ? '+' : '-'} ${k}e^{-j\omega_0 t}$를 간단히 하면?`, cos ? pool[0] : pool[2], pool, [
        cos ? R`$e^{j\theta} + e^{-j\theta} = 2\cos\theta$` : R`$e^{j\theta} - e^{-j\theta} = 2j\sin\theta$`,
        cos ? R`$${k} \times 2\cos\omega_0 t = ${2 * k}\cos\omega_0 t$` : R`$${k} \times 2j\sin\omega_0 t = j${2 * k}\sin\omega_0 t$`,
      ], cos ? { [pool[1]]: '더하면 2cos이라서 2가 한 번 더 곱해져요.' } : { [pool[3]]: '빼면 2j·sin이에요. j가 빠졌어요.', [pool[4]]: '빼면 2j·sin이라서 2가 한 번 더 곱해져요.' });
    },
  },
  {
    id: 'phasor', lecture: 1, name: '페이저', tex: R`A\cos(\omega_0 t + \phi) \;\to\; Ae^{j\phi} = A\angle\phi`, cards: ['1-phasor'],
    make(r) {
      const A = one(r, [2, 4, 6, 10]);
      if (one(r, [0, 1])) {
        const p = one(r, [30, 45, 60, 90, -30, -45, -60]);
        const w = one(r, [50, 100, 200]);
        const deg = (x: number) => R`${x}^\circ`;
        return expr(R`$${A}\cos(${w}\pi t ${p < 0 ? '-' : '+'} ${deg(Math.abs(p))})$의 페이저는?`, R`${A}\angle ${deg(p)}`, [
          [R`${A}\angle ${deg(-p)}`, '각도의 부호를 그대로 가져와야 해요.'],
          [R`${A / 2}\angle ${deg(p)}`, '크기는 앞에 붙은 수 그대로예요.'],
          [R`${A}\angle ${w}\pi`, '도는 속도는 떼어 두고 출발 각도만 적어요.'],
          [R`${w}\pi\angle ${deg(p)}`, '크기 자리에는 앞에 붙은 수가 와요.'],
        ], [`크기 $A = ${A}$, 출발 각도 $\\phi = ${deg(p)}$`, R`$${w}\pi t$는 공통으로 도는 부분이라 떼어 둔다`]);
      }
      const p = one(r, [60, -60, 120]);
      const v = p === 120 ? -A / 2 : A / 2;
      return num(R`페이저 $${A}\angle ${p}^\circ$의 가로(실수) 성분은?`, v, '', [[-v, p === 120 ? '90도를 넘으면 왼쪽이라 마이너스예요.' : 'cos의 부호를 다시 보세요.'], [A, '크기 전체가 아니라 cos을 곱한 만큼이에요.'], [0], [-A]], [`가로 성분 $= A\\cos\\phi = ${A}\\cos(${p}^\\circ)$`, `$= ${A} \\times ${p === 120 ? '(-0.5)' : '0.5'} = ${v}$`]);
    },
  },
  // ---- 2강
  {
    id: 'harmonic', lecture: 2, name: '기본 주파수와 고조파', tex: R`f_0 = \frac{1}{T_0}, \quad f_n = n f_0`, cards: ['2-fs-f0'],
    make(r) {
      const T = one(r, [2, 4, 5, 10, 20]), n = one(r, [1, 2, 3, 5]);
      const f0 = 1000 / T;
      const what = n === 1 ? '기본 주파수' : `제${n}고조파 주파수`;
      return num(`주기가 $T_0 = ${T}$ ms인 신호의 ${what}는?`, n * f0, 'Hz', [[n === 1 ? 2 * f0 : f0, n === 1 ? undefined : `기본 주파수까지만 구했어요. ${n}배를 해야 해요.`], [(n * f0) / 1000, 'ms를 초로 바꾸지 않았어요.'], [(n + 1) * f0, '제n고조파는 기본 주파수의 n배예요.'], [T]], [R`$f_0 = \dfrac{1}{T_0} = \dfrac{1}{${numTex(T / 1000)}} = ${f0}$ Hz`, ...(n > 1 ? [`$${n}f_0 = ${n * f0}$ Hz`] : [])]);
    },
  },
  {
    id: 'fs-read', lecture: 2, name: '푸리에 급수에서 계수 읽기', tex: R`\begin{aligned} f(t) = A_0 &+ \sum A_n \cos 2\pi n f_0 t \\ &+ \sum B_n \sin 2\pi n f_0 t \end{aligned}`, cards: ['2-fs-formula', '2-fs-dc'],
    make(r) {
      const [a0, a1, b2] = shuffle([2, 3, 4, 5, 6, 7], r);
      const f0 = one(r, [10, 50, 100]);
      const [name, v, step] = one(r, [
        ['한 주기 평균값(직류 성분)', a0, `출렁이는 항은 한 주기 평균이 0이라 $A_0 = ${a0}$만 남는다`],
        ['$A_1$', a1, `$\\cos$ 앞이고 주파수가 $${f0}$ Hz(1배)인 항의 계수`],
        ['$B_2$', b2, `$\\sin$ 앞이고 주파수가 $${2 * f0}$ Hz(2배)인 항의 계수`],
        ['$B_1$', 0, `주파수가 $${f0}$ Hz(1배)인 $\\sin$ 항이 없으니 0`],
      ] as const);
      return num(`기본 주파수가 $${f0}$ Hz인 신호 $f(t) = ${a0} + ${a1}\\cos ${2 * f0}\\pi t + ${b2}\\sin ${4 * f0}\\pi t$ 에서 ${name}은?`, v, '', [[a0], [a1], [b2], [0], [a0 + a1 + b2]], [`$${2 * f0}\\pi t = 2\\pi \\cdot ${f0}t$, $${4 * f0}\\pi t = 2\\pi \\cdot ${2 * f0}t$`, step]);
    },
  },
  {
    id: 'fs-a0', lecture: 2, name: '푸리에 계수 A₀', tex: R`A_0 = \frac{1}{T_0} \int_{-T_0/2}^{T_0/2} f(t)\,dt`, cards: ['2-fs-a0', '2-fs-dc'],
    make(r) {
      const A = one(r, [2, 4, 6, 8, 10]);
      const [T, on] = one(r, [[4, 1], [4, 2], [4, 3], [5, 2], [8, 2], [10, 4]] as const);
      return num(`주기 $T_0 = ${T}$초 중 $${on}$초는 높이 $${A}$, 나머지는 $0$인 신호의 $A_0$는?`, (A * on) / T, '', [[(2 * A * on) / T, '직류는 앞이 2/T₀가 아니라 1/T₀이에요.'], [A * on, '주기로 나누지 않았어요.'], [(A * A * on) / T, '제곱하면 전력이에요. A₀는 그냥 평균이에요.'], [A]], [`한 주기 넓이 $= ${A} \\times ${on} = ${A * on}$`, R`$A_0 = \dfrac{${A * on}}{${T}} = ${numTex((A * on) / T)}$`]);
    },
  },
  {
    id: 'fs-an', lecture: 2, name: '푸리에 계수 Aₙ, Bₙ', tex: R`\begin{aligned} A_n &= \frac{2}{T_0} \int f(t)\cos\frac{2\pi n t}{T_0}\,dt \\ B_n &= \frac{2}{T_0} \int f(t)\sin\frac{2\pi n t}{T_0}\,dt \end{aligned}`, cards: ['2-fs-an', '2-fs-bn', '2-why-two'],
    make(r) {
      const T = one(r, [4, 5, 8, 10]), v = one(r, [1, 2, 3, 4, 6]);
      const S = (v * T) / 2;
      const [name, fn] = one(r, [['A_n', '\\cos'], ['B_n', '\\sin']] as const);
      return num(R`주기가 $T_0 = ${T}$이고, 한 주기 동안 $\int f(t)${fn}\frac{2\pi n t}{T_0}\,dt = ${numTex(S)}$ 이다. $${name}$은?`, v, '', [[v / 2, '앞에 1/T₀이 아니라 2/T₀가 붙어요 (두코코의 2).'], [2 * S, '주기로 나누지 않았어요.'], [S, '앞에 붙는 2/T₀를 곱하지 않았어요.'], [(S * T) / 2, '2/T₀를 뒤집어서 곱했어요.']], [R`$${name} = \dfrac{2}{T_0} \times ${numTex(S)} = \dfrac{2}{${T}} \times ${numTex(S)} = ${v}$`]);
    },
  },
  {
    id: 'cos-square', lecture: 2, name: 'cos²의 평균 = ½', tex: R`\cos^2 A = \frac{1}{2}\cos 2A + \frac{1}{2}`, cards: ['2-cos-square', '2-zero-integral'],
    make(r) {
      const A = one(r, [2, 4, 6, 8, 10]), w = one(r, [2, 50, 100]);
      const fn = one(r, ['\\cos', '\\sin']);
      return num(R`$${A}${fn} ${w}\pi t$의 평균 전력(제곱의 평균)은?`, (A * A) / 2, '', [[A * A, '출렁이는 제곱의 평균은 ½이에요. 2로 나눠야 해요.'], [A / 2, '크기를 제곱하지 않았어요.'], [0, '제곱하면 항상 0 이상이라 평균이 0이 아니에요.'], [(A * A) / 4]], [`제곱하면 $${A * A}${fn}^2 ${w}\\pi t$`, R`$${fn}^2$의 평균은 $\dfrac{1}{2}$이라서 $${A * A} \times \dfrac{1}{2} = ${(A * A) / 2}$`]);
    },
  },
  {
    id: 'ft-zero', lecture: 2, name: '푸리에 변환에 f = 0 넣기', tex: R`F(f) = \int_{-\infty}^{\infty} f(t)\, e^{-j2\pi f t}\,dt`, cards: ['2-ft'],
    make(r) {
      const A = one(r, [2, 3, 4, 5]);
      const w = one(r, [2, 3, 4, 5, 6].filter((x) => x !== A));
      return num(`높이 $${A}$, 폭 $${w}$초인 네모 신호 하나를 푸리에 변환했다. $f = 0$에서의 값 $F(0)$은?`, A * w, '', [[A * A * w, '제곱하면 에너지예요. 변환은 신호를 그대로 적분해요.'], [0, 'e의 0제곱은 0이 아니라 1이에요.'], [A, '폭을 곱하지 않았어요.'], [1]], [`$f = 0$이면 $e^{-j2\\pi \\cdot 0 \\cdot t} = e^0 = 1$`, R`$F(0) = \int f(t)\,dt$ = 네모의 넓이 $= ${A} \times ${w} = ${A * w}$`]);
    },
  },
  // ---- 3강
  {
    id: 'pair-const', lecture: 3, name: '상수와 델타의 짝', tex: R`1 \leftrightarrow \delta(f), \quad \delta(t) \leftrightarrow 1`, cards: ['3-pair-one', '3-pair-delta'],
    make(r) {
      const k = one(r, [2, 3, 4, 5, 7]);
      return one(r, [true, false])
        ? expr(`시간 신호 $f(t) = ${k}$ (계속 평평)의 푸리에 변환은?`, R`${k}\,\delta(f)`, [[`${k}`, '평평한 것의 짝은 뾰족한 것이에요.'], [R`\delta(f-${k})`, '곱한 수는 자리가 아니라 크기로 가요.'], [R`\frac{1}{${k}}\,\delta(f)`, '시간에서 곱한 수는 주파수에서도 그대로 곱해져요.'], [R`\delta(f)`, `앞에 붙은 ${k}를 빼먹었어요.`]], [R`$1 \leftrightarrow \delta(f)$의 양쪽에 $${k}$를 곱한다`])
        : expr(R`시간 신호 $f(t) = ${k}\,\delta(t)$의 푸리에 변환은?`, `${k}`, [[R`${k}\,\delta(f)`, '뾰족한 것의 짝은 평평한 것이에요.'], ['1', `앞에 붙은 ${k}를 빼먹었어요.`], [R`\frac{1}{${k}}`, '시간에서 곱한 수는 주파수에서도 그대로 곱해져요.'], [R`\delta(f-${k})`, '뾰족한 것의 짝은 평평한 것이에요.']], [R`$\delta(t) \leftrightarrow 1$의 양쪽에 $${k}$를 곱한다`]);
    },
  },
  {
    id: 'pair-rect', lecture: 3, name: '네모 신호의 변환', tex: R`\text{rect}\Big(\frac{t}{\tau}\Big) \leftrightarrow \tau\,\text{sinc}(\tau f)`, cards: ['3-pair-rect', '3-rect-width'],
    make(r) {
      const A = one(r, [1, 2, 3, 5]), w = one(r, [2, 3, 4, 5]);
      const sinc = (k: string, x: string) => R`${k}\,\text{sinc}(${x})`;
      return expr(R`$${co(A)}\,\text{rect}\big(\frac{t}{${w}}\big)$의 푸리에 변환은?`, sinc(`${A * w}`, `${w}f`), [
        [sinc(co(A), `${w}f`), 'τ는 안에만이 아니라 밖에도 하나 곱해져요.'],
        [sinc(`${A * w}`, `f/${w}`), 'sinc 안에서는 나누기가 아니라 곱하기예요.'],
        [sinc(`${A * w}`, 'f'), 'τ는 밖에만이 아니라 안에도 하나 곱해져요.'],
        [sinc(R`\frac{${A}}{${w}}`, `f/${w}`), 'τ가 뒤집혀서 곱하기로 나와야 해요.'],
      ], [`폭 $\\tau = ${w}$가 밖에 하나, 안에 하나: $${w}\\,\\text{sinc}(${w}f)$`, ...(A > 1 ? [`높이 $${A}$를 곱해서 $${A * w}\\,\\text{sinc}(${w}f)$`] : []), `확인: $f = 0$에서의 값 $${A * w}$ = 네모의 넓이 $${A} \\times ${w}$`]);
    },
  },
  {
    id: 'rect-null', lecture: 3, name: '싱크가 처음 0이 되는 곳', tex: R`\text{rect}\Big(\frac{t}{\tau}\Big) \leftrightarrow \tau\,\text{sinc}(\tau f), \quad f = \frac{1}{\tau}`, cards: ['3-pair-rect', '3-rect-width', '3-sinc-def'],
    make(r) {
      const ms = one(r, [1, 2, 4, 5, 10, 20]), f = 1000 / ms;
      return num(`폭이 $\\tau = ${ms}$ ms인 네모 신호의 스펙트럼이 처음 $0$이 되는 주파수는? (양수 쪽)`, f, 'Hz', [[f / 1000, 'ms를 초로 바꾸지 않았어요.'], [f / 2, '폭의 절반이 아니라 폭 전체를 뒤집어요.'], [2 * f], [10 * f]], [R`$\text{sinc}(\tau f)$는 안이 $1$일 때 처음 $0$: $\tau f = 1$`, R`$f = \dfrac{1}{\tau} = \dfrac{1}{${numTex(ms / 1000)}} = ${f}$ Hz`]);
    },
  },
  {
    id: 'sinc-value', lecture: 3, name: '싱크 함수의 값', tex: R`\text{sinc}(x) = \frac{\sin \pi x}{\pi x}`, cards: ['3-sinc-def', '3-sinc-sa'],
    make(r) {
      const [x, v, steps] = one(r, [
        ['0', '1', ['가운데가 가장 높은 곳이고 그 값이 1이다. (0/0 꼴이라 외워 둔다)']],
        ['1', '0', [R`$\dfrac{\sin\pi}{\pi} = \dfrac{0}{\pi} = 0$`]],
        ['3', '0', [R`$\dfrac{\sin 3\pi}{3\pi} = 0$ (정수마다 0)`]],
        ['-2', '0', [R`$\sin(-2\pi) = 0$이라서 0 (0이 아닌 정수마다 0)`]],
        [R`\frac{1}{2}`, R`\frac{2}{\pi}`, [R`$\dfrac{\sin(\pi/2)}{\pi/2} = \dfrac{1}{\pi/2} = \dfrac{2}{\pi}$`]],
        [R`\frac{3}{2}`, R`-\frac{2}{3\pi}`, [R`$\dfrac{\sin(3\pi/2)}{3\pi/2} = \dfrac{-1}{3\pi/2} = -\dfrac{2}{3\pi}$`]],
      ] as [string, string, string[]][]);
      return fromPool(R`$\text{sinc}(${x})$의 값은?`, v, ['0', '1', R`\frac{2}{\pi}`, R`-\frac{2}{3\pi}`, R`\frac{1}{\pi}`], steps);
    },
  },
  {
    id: 'pair-cos-sin', lecture: 3, name: 'cos·sin의 변환', tex: R`\begin{aligned} \cos 2\pi f_0 t &\leftrightarrow \tfrac{1}{2}[\delta(f-f_0)+\delta(f+f_0)] \\ \sin 2\pi f_0 t &\leftrightarrow \tfrac{1}{2j}[\delta(f-f_0)-\delta(f+f_0)] \end{aligned}`, cards: ['3-pair-cos', '3-pair-sin', '3-cos-200pi'],
    make(r) {
      const A = one(r, [2, 4, 6, 10]), f0 = one(r, [5, 10, 50, 100]), cos = one(r, [true, false]);
      const h = A / 2, half = co(h), overJ = R`\frac{${h}}{j}`;
      const ans = cos ? PAIR(half, f0, '+') : PAIR(overJ, f0, '-');
      return expr(`$${A}\\${cos ? 'cos' : 'sin'} ${2 * f0}\\pi t$의 푸리에 변환은?`, ans, [
        [cos ? PAIR(half, 2 * f0, '+') : PAIR(overJ, 2 * f0, '-'), `${2 * f0}π = 2π × ${f0}이라서 화살표 자리는 ${f0}이에요.`],
        [cos ? PAIR(String(A), f0, '+') : PAIR(R`\frac{${A}}{j}`, f0, '-'), '크기는 양쪽이 반씩 나눠 가져요.'],
        [cos ? PAIR(overJ, f0, '-') : PAIR(half, f0, '+'), 'cos은 ½에 더하기, sin은 1/2j에 빼기예요.'],
        [cos ? PAIR(half, f0, '-') : PAIR(half, f0, '-'), cos ? 'cos은 더하기예요.' : 'sin은 분모에 j가 있어요.'],
      ], [R`$${2 * f0}\pi = 2\pi f_0$이라서 $f_0 = ${f0}$ Hz`, cos ? R`$${A} \times \dfrac{1}{2} = ${h}$, $\cos$은 더하기` : R`$${A} \times \dfrac{1}{2j} = \dfrac{${h}}{j}$, $\sin$은 빼기`]);
    },
  },
  {
    id: 'pair-step', lecture: 3, name: '계단·부호 함수의 변환', tex: R`\begin{aligned} \text{sgn}(t) &\leftrightarrow \frac{1}{j\pi f} \\ u(t) &\leftrightarrow \frac{1}{2}\delta(f) + \frac{1}{j2\pi f} \end{aligned}`, cards: ['3-pair-sgn', '3-pair-step', '3-step-from-sgn'],
    make(r) {
      const k = one(r, [2, 4, 6, 8]), h = k / 2;
      const d = (c: number) => R`${co(c)}\,\delta(f)`;
      const over = (n: number) => R`\frac{${n}}{j\pi f}`;
      if (one(r, [true, false])) return expr(R`$${k}\,u(t)$의 푸리에 변환은?`, `${d(h)} + ${over(h)}`, [
        [`${d(k)} + ${over(h)}`, 'δ(f) 앞에도 ½이 있어요.'],
        [`${d(h)} + ${over(k)}`, 'u(t) 쪽은 분모에 2가 있어요 (j2πf).'],
        [over(h), '평균값 때문에 생기는 δ(f) 항이 빠졌어요.'],
        [over(k), '이건 sgn(t)의 짝이에요.'],
      ], [R`$${k} \times \dfrac{1}{2}\delta(f) = ${d(h)}$`, R`$${k} \times \dfrac{1}{j2\pi f} = ${over(h)}$`]);
      return expr(R`$${k}\,\text{sgn}(t)$의 푸리에 변환은?`, over(k), [
        [over(h), 'sgn 쪽은 분모에 2가 없어요.'],
        [`${d(h)} + ${over(h)}`, '이건 u(t)의 짝이에요. sgn은 평균이 0이라 δ(f)가 없어요.'],
        [`${d(k)} + ${over(k)}`, 'sgn은 평균이 0이라 δ(f)가 없어요.'],
        [R`\frac{${k}}{\pi f}`, '분모에 j가 빠졌어요.'],
      ], [R`$\text{sgn}(t) \leftrightarrow \dfrac{1}{j\pi f}$에 $${k}$를 곱한다`]);
    },
  },
  {
    id: 'time-shift', lecture: 3, name: '시간 천이 (시마마)', tex: R`f(t-t_0) \leftrightarrow F(f)\,e^{-j2\pi f t_0}`, cards: ['3-time-shift', '3-simama'],
    make(r) {
      const a = one(r, [2, 3, 4, 5]), minus = one(r, [true, false]);
      const [s, o] = minus ? ['-', '+'] : ['+', '-'];
      return expr(`$f(t ${s} ${a})$의 푸리에 변환을 $F(f)$로 쓰면?`, `F(f)\\,e^{${s}j${2 * a}\\pi f}`, [
        [`F(f)\\,e^{${o}j${2 * a}\\pi f}`, minus ? '시마마: 시간축이 마이너스면 지수도 마이너스예요.' : '시간축이 플러스면 지수도 플러스예요.'],
        [`F(f)\\,e^{${s}j${a}\\pi f}`, '2πf에 곱해야 해서 2가 하나 더 있어요.'],
        [`F(f ${s} ${a})`, '시간을 옮기면 주파수 쪽은 e가 곱해져요. 자리를 옮기는 게 아니에요.'],
        [`${a}F(f)`, '옮긴 양은 앞에 곱하는 게 아니라 지수로 들어가요.'],
      ], [`시간축이 ${minus ? '마이너스' : '플러스'} → 지수도 ${minus ? '마이너스' : '플러스'}`, `$e^{${s}j2\\pi f \\cdot ${a}} = e^{${s}j${2 * a}\\pi f}$`]);
    },
  },
  {
    id: 'freq-shift', lecture: 3, name: '주파수 천이 (주마플)', tex: R`f(t)\,e^{+j2\pi f_0 t} \leftrightarrow F(f-f_0)`, cards: ['3-freq-shift', '3-simama', '3-delta-back'],
    make(r) {
      const f0 = one(r, [3, 5, 10, 50]), plus = one(r, [true, false]);
      const [s, o] = plus ? ['+', '-'] : ['-', '+'];
      if (one(r, [true, false])) return expr(`$f(t)\\,e^{${s}j${2 * f0}\\pi t}$의 푸리에 변환을 $F$로 쓰면?`, `F(f ${o} ${f0})`, [
        [`F(f ${s} ${f0})`, '주마플: 주파수축의 부호와 지수의 부호는 반대예요.'],
        [`F(f ${o} ${2 * f0})`, `${2 * f0}π = 2π × ${f0}이라서 옮긴 양은 ${f0}이에요.`],
        [`F(f ${s} ${2 * f0})`, '부호와 옮긴 양을 둘 다 다시 보세요.'],
        [`F(f)\\,e^{${o}j${2 * f0}\\pi f}`, '시간 쪽에 e가 곱해지면 주파수 쪽은 자리가 옮겨져요.'],
      ], [`$${2 * f0}\\pi = 2\\pi f_0$이라서 $f_0 = ${f0}$`, `지수가 ${plus ? '플러스' : '마이너스'} → 주파수축은 ${plus ? '마이너스' : '플러스'}: $F(f ${o} ${f0})$`]);
      return expr(R`$\delta(f ${o} ${f0})$를 시간 신호로 되돌리면?`, `e^{${s}j${2 * f0}\\pi t}`, [
        [`e^{${o}j${2 * f0}\\pi t}`, '주마플: 주파수축의 부호와 지수의 부호는 반대예요.'],
        [`e^{${s}j${f0}\\pi t}`, '2πf₀t라서 2가 하나 더 있어요.'],
        [R`\cos ${2 * f0}\pi t`, 'cos은 화살표가 양쪽에 두 개예요. 하나면 e 하나예요.'],
        [R`\delta(t ${o} ${f0})`, '뾰족한 것의 짝은 뾰족하지 않아요.'],
      ], [R`$\delta(f) \leftrightarrow 1$에서 출발한다`, `주파수축이 ${plus ? '마이너스' : '플러스'} → 지수는 ${plus ? '플러스' : '마이너스'}: $e^{${s}j2\\pi \\cdot ${f0}t} = e^{${s}j${2 * f0}\\pi t}$`]);
    },
  },
  {
    id: 'diff-int', lecture: 3, name: '미분과 적분', tex: R`\frac{d}{dt}f(t) \leftrightarrow j2\pi f\,F(f), \quad \int f(t)\,dt \leftrightarrow \frac{F(f)}{j2\pi f}`, cards: ['3-diff-int'],
    make(r) {
      const f = one(r, [2, 5, 10, 50]), m = one(r, [2, 3, 4, 5]);
      if (one(r, [true, false])) return num(`$f = ${f}$ Hz에서 $|F(f)| = ${m}$이다. 신호를 시간에서 미분하면 이 주파수의 크기는?`, 2 * f * m, 'π', [[f * m, '2πf에서 2를 빼먹었어요.'], [2 * f, '원래 크기를 곱하지 않았어요.'], [m / (2 * f), '나누는 건 적분이에요. 미분은 곱하기예요.'], [m]], [R`미분은 $j2\pi f$ 곱하기, $j$는 각도만 돌리니 크기는 $2\pi f$배`, R`$2\pi \times ${f} \times ${m} = ${2 * f * m}\pi$`]);
      return num(R`$f = ${f}$ Hz에서 $|F(f)| = ${2 * f * m}\pi$이다. 신호를 시간에서 적분하면 이 주파수의 크기는?`, m, '', [[2 * m, '2πf에서 2를 빼먹었어요.'], [2 * f * m, '2πf로 나누지 않았어요.'], [m / 2], [4 * f * f * m, '곱하는 건 미분이에요. 적분은 나누기예요.']], [R`적분은 $j2\pi f$로 나누기, 크기는 $2\pi f$로 나눈다`, R`$\dfrac{${2 * f * m}\pi}{2\pi \times ${f}} = ${m}$`]);
    },
  },
];

export const DRILL_LECTURES = [...new Set(DRILLS.map((d) => d.lecture))];

const noteIds = (d: Drill) => d.cards.map((c) => `n:통신-${c}`);
export const drillsForNote = (noteId: string) => DRILLS.filter((d) => noteIds(d).includes(noteId));
/** Drills still worth asking: a lecture's drill goes away once the learner has deleted every card it practises. */
export const drillsInUse = (drills: Drill[], cards: Pick<Note, 'id' | 'subject' | 'lecture'>[]) =>
  drills.filter((d) => notesForDrill(d, cards).length > 0 || !cards.some((n) => n.subject === '통신' && n.lecture === d.lecture));
export const notesForDrill = <T extends { id: string }>(d: Drill, notes: T[]) => notes.filter((n) => noteIds(d).includes(n.id));

/** The five choices in random order. */
export const choicesOf = (p: Problem, r: Rng = Math.random) => shuffle([p.answer, ...p.wrong], r);

/** Reads a typed answer: '0.02', '1/50', '−3', '1,000'. null if it is not a number. */
export function parseTyped(s: string): number | null {
  const t = s.replace(/[\s,]/g, '').replace(/[−–]/g, '-');
  const m = t.match(/^([+-]?(?:\d+\.?\d*|\.\d+))(?:\/(\d+\.?\d*|\.\d+))?$/);
  if (!m) return null;
  const v = Number(m[1]) / (m[2] ? Number(m[2]) : 1);
  return Number.isFinite(v) ? v : null;
}

/** The choice a typed number stands for (the answer, a known slip, or neither). 0.5% of rounding is fine. */
export function matchTyped(p: Problem, v: number): Choice {
  const hit = (c: Choice) => c.num !== undefined && Math.abs(c.num - v) <= 0.005 * Math.abs(c.num) + 1e-12;
  return hit(p.answer) ? p.answer : p.wrong.find(hit) ?? { tex: numTex(v), num: v };
}

export interface DrillStat {
  n: number;
  ok: number;
  /** Right answers in a row. */
  run: number;
  at: number;
}
export type DrillStats = Record<string, DrillStat>;

export function addResult(stats: DrillStats, id: string, ok: boolean, at: number): DrillStats {
  const s = stats[id] ?? { n: 0, ok: 0, run: 0, at };
  return { ...stats, [id]: { n: s.n + 1, ok: s.ok + (ok ? 1 : 0), run: ok ? s.run + 1 : 0, at } };
}

/** A session: formulas missed last time or never tried come first, then the shortest runs of right answers. */
export function pickDrills(pool: Drill[], stats: DrillStats, count: number, r: Rng = Math.random): Drill[] {
  const sorted = shuffle(pool, r).sort((a, b) => Math.min(3, stats[a.id]?.run ?? 0) - Math.min(3, stats[b.id]?.run ?? 0));
  return sorted.length ? shuffle(Array.from({ length: count }, (_, i) => sorted[i % sorted.length]), r) : [];
}
