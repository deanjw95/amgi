import katex from 'katex';
import { describe, expect, it } from 'vitest';
import { addResult, choicesOf, DRILLS, drillsForNote, drillsInUse, matchTyped, parseTyped, pickDrills, type Problem } from '../src/lib/drills';

/** Repeatable random numbers. */
function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const RUNS = 400;
const each = (id: string, check: (p: Problem) => void) => {
  const d = DRILLS.find((x) => x.id === id)!;
  for (let i = 0; i < RUNS; i++) check(d.make(seeded(i)));
};
/** Numbers in the question, in order. */
const nums = (s: string) => (s.replace(/_\{?\w\}?/g, '').match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

describe('every 대입 문제', () => {
  for (const d of DRILLS) {
    it(`${d.id}: five different choices and valid TeX`, () => {
      const tex = (s: string) => katex.renderToString(s, { throwOnError: true, strict: 'ignore' });
      const rich = (s: string) => {
        const parts = s.split('$');
        expect(parts.length % 2, s).toBe(1);
        expect(s).not.toMatch(/undefined|NaN|\$\{|\\\$/);
        parts.forEach((p, i) => i % 2 && tex(p));
      };
      tex(d.tex);
      for (let i = 0; i < RUNS; i++) {
        const p = d.make(seeded(i));
        const choices = choicesOf(p, seeded(i));
        expect(new Set(choices.map((c) => c.tex)).size, `${p.ask} ${choices.map((c) => c.tex)}`).toBe(5);
        choices.forEach((c) => tex(c.tex));
        [p.ask, ...p.steps, ...p.wrong.map((w) => w.why ?? '')].forEach(rich);
        // a typed right answer is right, and no wrong choice is close enough to pass
        if (p.answer.num !== undefined) {
          expect(matchTyped(p, p.answer.num)).toBe(p.answer);
          p.wrong.forEach((w) => expect(matchTyped(p, w.num!)).toBe(w));
        }
      }
    });
  }
});

// the answers worked out again another way, from the numbers in the question
describe('answers', () => {
  const near = (p: Problem, v: number) => expect(p.answer.num, p.ask).toBeCloseTo(v, 6);
  /** Integral over [0, T] by the midpoint rule. */
  const integrate = (f: (t: number) => number, T: number, n = 2000) => {
    let s = 0;
    for (let i = 0; i < n; i++) s += f(((i + 0.5) * T) / n);
    return (s * T) / n;
  };

  it('frequency, period and angular frequency', () => {
    each('freq-period', (p) => near(p, 1 / (nums(p.ask)[0] * (p.ask.includes('ms') ? 1e-3 : 1))));
    each('angular-freq', (p) => near(p, p.ask.includes('cos') ? nums(p.ask)[0] / 2 : p.ask.includes('주기') ? 2 / nums(p.ask)[0] : 2 * nums(p.ask)[0]));
    each('omega-t', (p) => { const [f, ms] = nums(p.ask.replace('f_0', '')); near(p, (360 * f * ms) / 1000); });
    each('harmonic', (p) => { const [T, n] = nums(p.ask.replace('T_0', '')); near(p, (1000 / T) * (n ?? 1)); });
    each('rect-null', (p) => near(p, 1000 / nums(p.ask)[0]));
  });

  it('energy, power, averages and coefficients by adding up the signal', () => {
    each('energy', (p) => { const [A, w] = nums(p.ask); near(p, integrate((t) => (t < w ? A * A : 0), 2 * w)); });
    each('power', (p) => { const [T, on, A] = nums(p.ask); near(p, integrate((t) => (t < on ? A * A : 0), T) / T); });
    each('fs-a0', (p) => { const [T, on, A] = nums(p.ask.replace('T_0', '')); near(p, integrate((t) => (t < on ? A : 0), T) / T); });
    each('cos-square', (p) => { const [A, w] = nums(p.ask); near(p, integrate((t) => (A * Math.cos(w * Math.PI * t)) ** 2, 2 / w) / (2 / w)); });
    each('ft-zero', (p) => { const [A, w] = nums(p.ask); near(p, A * w); });
    // put the coefficient back: the integral of v·cos² over a period must be the number in the question
    each('fs-an', (p) => {
      const T = Number(p.ask.match(/T_0 = (\d+)/)![1]), S = Number(p.ask.match(/dt = ([\d.]+)/)![1]);
      expect(integrate((t) => p.answer.num! * Math.cos((2 * Math.PI * t) / T) ** 2, T)).toBeCloseTo(S, 6);
    });
    each('fs-read', (p) => {
      const [, f0, a0, a1, w1, b2, w2] = p.ask.match(/가 \$(\d+)\$ Hz.*= (\d+) \+ (\d+)\\cos (\d+)\\pi t \+ (\d+)\\sin (\d+)/)!.map(Number);
      const f = (t: number) => a0 + a1 * Math.cos(w1 * Math.PI * t) + b2 * Math.sin(w2 * Math.PI * t);
      const T = 1 / f0;
      const [n, g] = p.ask.includes('A_1') ? [1, Math.cos] : p.ask.includes('B_2') ? [2, Math.sin] : p.ask.includes('B_1') ? [1, Math.sin] : [0, Math.cos];
      expect(((n ? 2 : 1) / T) * integrate((t) => f(t) * g(2 * Math.PI * n * f0 * t), T)).toBeCloseTo(p.answer.num!, 6);
    });
    each('diff-int', (p) => { const [f, m] = nums(p.ask); near(p, p.ask.includes('미분') ? 2 * f * m : m / (2 * f)); });
  });

  // expressions are evaluated as complex numbers [re, im]
  type C = [number, number];
  const same = (a: C, b: C, msg: string) => { expect(a[0], msg).toBeCloseTo(b[0], 6); expect(a[1], msg).toBeCloseTo(b[1], 6); };
  /** Small TeX evaluator for the choices used below. */
  const value = (tex: string, vars: Record<string, C> = {}): C => {
    let s = tex.replace(/\\,|\\left|\\right|\\big|\s/g, '').replace(/\[/g, '(').replace(/\]/g, ')');
    const mul = (a: C, b: C): C => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
    const div = (a: C, b: C): C => { const d = b[0] ** 2 + b[1] ** 2; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
    const eat = (t: string) => (s.startsWith(t) ? ((s = s.slice(t.length)), true) : false);
    const need = (t: string) => { if (!eat(t)) throw new Error(`expected ${t} at ${s} in ${tex}`); };
    const group = (): C => { need('{'); const v = sum(); need('}'); return v; };
    const paren = (): C => { need('('); const v = sum(); need(')'); return v; };
    const names = Object.keys(vars).sort((a, b) => b.length - a.length);
    function atom(): C | null {
      for (const n of names) if (eat(n)) return vars[n];
      const m = s.match(/^\d+(\.\d+)?/);
      if (m) { s = s.slice(m[0].length); return [Number(m[0]), 0]; }
      if (eat('\\frac')) { const a = group(); return div(a, group()); }
      if (eat('\\sqrt3')) return [Math.sqrt(3), 0];
      if (eat('\\pi')) return [Math.PI, 0];
      if (eat('j')) return [0, 1];
      if (eat('e^')) { const v = group(); const r = Math.exp(v[0]); return [r * Math.cos(v[1]), r * Math.sin(v[1])]; }
      if (eat('\\delta')) { const v = paren(); return [Math.abs(v[0]) < 1e-9 ? 1 : 0, 0]; }
      if (eat('\\text{sinc}')) { const x = paren()[0]; return [x ? Math.sin(Math.PI * x) / (Math.PI * x) : 1, 0]; }
      if (eat('\\cos')) { const x = product()[0]; return [Math.cos(x), 0]; }
      if (eat('\\sin')) { const x = product()[0]; return [Math.sin(x), 0]; }
      if (s.startsWith('(')) return paren();
      return null;
    }
    function product(): C {
      let v = atom();
      if (!v) throw new Error(`nothing at ${s} in ${tex}`);
      for (;;) {
        if (eat('/')) { v = div(v, atom()!); continue; }
        const n = atom();
        if (!n) return v;
        v = mul(v, n);
      }
    }
    function sum(): C {
      const neg = eat('-');
      let v = product();
      if (neg) v = [-v[0], -v[1]];
      for (;;) {
        if (eat('+')) { const n = product(); v = [v[0] + n[0], v[1] + n[1]]; }
        else if (eat('-')) { const n = product(); v = [v[0] - n[0], v[1] - n[1]]; }
        else return v;
      }
    }
    const out = sum();
    if (s) throw new Error(`left over: ${s} in ${tex}`);
    return out;
  };
  const inner = (p: Problem, i = 1) => p.ask.split('$')[i];

  it('complex numbers and exponentials', () => {
    each('j', (p) => {
      const pow = p.ask.match(/j\^\{(\d+)\}/);
      const n = pow ? Number(pow[1]) : 0;
      const want: C = pow ? [Math.round(Math.cos((n * Math.PI) / 2)), Math.round(Math.sin((n * Math.PI) / 2))] : [0, -nums(p.ask)[0]];
      same(value(p.answer.tex), want, p.ask);
      p.wrong.forEach((w) => expect(value(w.tex), p.ask).not.toEqual(value(p.answer.tex)));
    });
    each('euler', (p) => {
      same(value(p.answer.tex), value(inner(p)), p.ask);
      p.wrong.forEach((w) => expect(Math.hypot(value(w.tex)[0] - value(p.answer.tex)[0], value(w.tex)[1] - value(p.answer.tex)[1])).toBeGreaterThan(0.01));
    });
    const at = { '\\omega_0t': [0.7, 0] as C };
    each('cos-sin-exp', (p) => {
      const want = value(inner(p), at);
      same(value(p.answer.tex, at), want, p.ask);
      p.wrong.forEach((w) => { const v = value(w.tex, at); expect(Math.hypot(v[0] - want[0], v[1] - want[1]), `${p.ask} ${w.tex}`).toBeGreaterThan(0.01); });
    });
    each('phasor', (p) => {
      if (p.answer.num === undefined) {
        const m = inner(p).match(/^(\d+)\\cos\(.* ([+-]) (\d+)\^/)!;
        expect(p.answer.tex).toBe(`${m[1]}\\angle ${m[2] === '-' ? '-' : ''}${m[3]}^\\circ`);
      } else {
        const [A, deg] = nums(inner(p));
        near(p, A * Math.cos((deg * Math.PI) / 180));
      }
    });
    each('sinc-value', (p) => same(value(p.answer.tex), value(inner(p)), p.ask));
  });

  it('transform pairs, checked against the integral of the signal', () => {
    const F0 = [0, 0.13, 0.37, -0.21];
    each('pair-rect', (p) => {
      const m = inner(p).match(/^(\d*)\\,\\text\{rect\}\\big\(\\frac\{t\}\{(\d+)\}/)!;
      const A = Number(m[1] || 1), w = Number(m[2]);
      const F = (f: number): C => [2 * integrate((t) => A * Math.cos(2 * Math.PI * f * t), w / 2), 0];
      for (const f of F0) { const v = value(p.answer.tex, { f: [f, 0] }), t = F(f); expect(v[0], p.ask).toBeCloseTo(t[0], 4); }
      p.wrong.forEach((c) => expect(F0.some((f) => Math.abs(value(c.tex, { f: [f, 0] })[0] - F(f)[0]) > 0.01), `${p.ask} ${c.tex}`).toBe(true));
    });
    each('pair-const', (p) => {
      const k = nums(inner(p))[0], delta = inner(p).includes('delta');
      for (const f of [0, 1, k]) same(value(p.answer.tex, { f: [f, 0] }), [delta || f === 0 ? k : 0, 0], p.ask);
    });
    each('pair-cos-sin', (p) => {
      // inverse transform: every arrow gives size · e^(j2πft)
      const f0 = nums(inner(p))[1] / 2;
      const back = (tex: string, t: number) => [-2 * f0, -f0, f0, 2 * f0].reduce<C>((s, f) => {
        const a = value(tex, { f: [f, 0] }), c = Math.cos(2 * Math.PI * f * t), n = Math.sin(2 * Math.PI * f * t);
        return [s[0] + a[0] * c - a[1] * n, s[1] + a[0] * n + a[1] * c];
      }, [0, 0]);
      const t = 0.0137;
      const want = value(inner(p), { t: [t, 0] });
      same(back(p.answer.tex, t), want, p.ask);
      p.wrong.forEach((w) => { const v = back(w.tex, t); expect(Math.hypot(v[0] - want[0], v[1] - want[1]), `${p.ask} ${w.tex}`).toBeGreaterThan(1e-3); });
    });
    each('pair-step', (p) => {
      const k = nums(inner(p))[0], sgn = inner(p).includes('sgn'), f = 0.3;
      same(value(p.answer.tex, { f: [f, 0] }), [0, -k / ((sgn ? 1 : 2) * Math.PI * f)], p.ask);
      expect(p.answer.tex.includes('\\delta')).toBe(!sgn);
      if (!sgn) expect(p.answer.tex.startsWith(`${k === 2 ? '' : k / 2}\\,\\delta(f)`)).toBe(true);
    });
  });

  it('shifts: signs and sizes', () => {
    each('time-shift', (p) => {
      const [, s, a] = inner(p).match(/f\(t ([+-]) (\d+)\)/)!;
      expect(p.answer.tex).toBe(`F(f)\\,e^{${s}j${2 * Number(a)}\\pi f}`);
    });
    each('freq-shift', (p) => {
      const back = inner(p).match(/delta\(f ([+-]) (\d+)\)/);
      if (back) return expect(p.answer.tex).toBe(`e^{${back[1] === '-' ? '+' : '-'}j${2 * Number(back[2])}\\pi t}`);
      const [, s, w] = inner(p).match(/e\^\{([+-])j(\d+)\\pi t\}/)!;
      expect(p.answer.tex).toBe(`F(f ${s === '+' ? '-' : '+'} ${Number(w) / 2})`);
    });
  });
});

describe('practice', () => {
  it('reads typed numbers and names the slip', () => {
    expect(['0.02', '1/50', '−3', '1,000', '.5'].map(parseTyped)).toEqual([0.02, 0.02, -3, 1000, 0.5]);
    expect(['', '-', 'abc', '1/0', '2pi'].map(parseTyped)).toEqual([null, null, null, null, null]);
    const p: Problem = { ask: '', answer: { tex: '100', num: 100 }, wrong: [{ tex: '50', num: 50, why: '2를 빼먹었어요.' }], steps: [] };
    expect(matchTyped(p, 50).why).toBe('2를 빼먹었어요.');
    expect(matchTyped(p, 77)).toEqual({ tex: '77', num: 77 });
  });

  it('asks missed and untried formulas before ones already right', () => {
    let s = {};
    const pool = DRILLS.slice(0, 6);
    for (const d of pool.slice(0, 3)) for (let i = 0; i < 3; i++) s = addResult(s, d.id, true, i);
    s = addResult(s, pool[3].id, false, 9);
    expect(pickDrills(pool, s, 3, seeded(1)).map((d) => d.id).sort()).toEqual(pool.slice(3).map((d) => d.id).sort());
    expect(pickDrills(pool, s, 10, seeded(1))).toHaveLength(10);
    expect(pickDrills([], s, 10)).toEqual([]);
  });

  it('finds the problems for a card', () => {
    expect(drillsForNote('n:통신-1-angular-freq').map((d) => d.id)).toEqual(['angular-freq']);
    expect(drillsForNote('n:some-own-card')).toEqual([]);
  });

  it('drops the problems of deleted cards, but only in lectures that have cards', () => {
    const card = (id: string, lecture: number) => ({ id: `n:통신-${id}`, subject: '통신' as const, lecture });
    const used = drillsInUse(DRILLS, [card('1-omega-t', 1), card('1-power', 1)]);
    expect(used.filter((d) => d.lecture === 1).map((d) => d.id)).toEqual(['angular-freq', 'omega-t', 'power']);
    expect(used.filter((d) => d.lecture === 2)).toEqual(DRILLS.filter((d) => d.lecture === 2));
    expect(drillsInUse(DRILLS, [])).toEqual(DRILLS);
  });
});
