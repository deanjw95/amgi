import { useEffect, useMemo, useRef, useState } from 'react';
import { choicesOf, matchTyped, notesForDrill, parseTyped, type Choice, type Drill } from '../../lib/drills';
import { useVocab } from '../../lib/store';
import { RichText, Tex } from '../../tex';
import { Icon } from '../../ui';

export type DrillMode = 'choice' | 'typing';
const MODE_KEY = 'drillMode';
export const readDrillMode = (): DrillMode => (localStorage.getItem(MODE_KEY) === 'typing' ? 'typing' : 'choice');
export const saveDrillMode = (m: DrillMode) => localStorage.setItem(MODE_KEY, m);

/** One 대입 문제 with fresh numbers: five choices, or a typed number when the answer is one. Remount (key) for new numbers. */
export default function DrillCard({ drill, mode = readDrillMode(), onDone, onNext, nextLabel }: {
  drill: Drill;
  mode?: DrillMode;
  onDone?: (ok: boolean) => void;
  onNext: () => void;
  nextLabel: string;
}) {
  const { notes, cards, grade, recordDrill } = useVocab();
  const problem = useMemo(() => drill.make(Math.random), [drill]);
  const choices = useMemo(() => choicesOf(problem), [problem]);
  const [picked, setPicked] = useState<Choice | null>(null);
  const [value, setValue] = useState('');
  const [resent, setResent] = useState(false);
  const typing = mode === 'typing' && problem.answer.num !== undefined;
  const typed = parseTyped(value);
  const next = useRef<HTMLButtonElement>(null);
  const ok = picked === problem.answer;

  const settle = (c: Choice) => {
    if (picked) return;
    setPicked(c);
    void recordDrill(drill.id, c === problem.answer);
    onDone?.(c === problem.answer);
  };

  // the next button takes the focus, so Enter goes on and a phone scrolls down to the solution
  useEffect(() => {
    if (picked) next.current?.focus();
  }, [picked]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (picked || typing || (e.target as HTMLElement)?.tagName === 'INPUT') return;
      const c = choices[Number(e.key) - 1];
      if (c) settle(c);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // only a card already being studied can come back sooner
  const card = notesForDrill(drill, notes).find((n) => n.type === 'formula' && cards.has(n.id));
  const unit = problem.unit ? ` ${problem.unit}` : '';

  return (
    <div className="drill">
      <div className="qcard">
        <span className="small muted">{drill.name} · {drill.lecture}강</span>
        <div className="ask"><RichText text={problem.ask} /></div>
      </div>

      {typing ? (
        <form className="field" onSubmit={(e) => { e.preventDefault(); if (typed !== null) settle(matchTyped(problem, typed)); }}>
          <label htmlFor="drill-answer">내 답 (소수나 분수로)</label>
          <div className="typed">
            <button type="button" className="icon-btn" aria-label="부호 바꾸기" disabled={!!picked} onClick={() => setValue((v) => (v.startsWith('-') ? v.slice(1) : `-${v}`))}>±</button>
            <input
              id="drill-answer" className="input en big" inputMode="decimal" autoComplete="off" value={value} readOnly={!!picked}
              onChange={(e) => setValue(e.target.value)} placeholder="숫자 입력"
              style={picked ? { borderColor: `var(--${ok ? 'easy' : 'again'})` } : undefined}
            />
            {problem.unit && <span className="unit">{problem.unit}</span>}
          </div>
          {!picked && <button className="btn" disabled={typed === null}>정답 확인</button>}
        </form>
      ) : (
        <div className="options">
          {choices.map((c, k) => {
            const cls = !picked ? '' : c === problem.answer ? 'right' : c === picked ? 'wrong' : '';
            return (
              <button key={c.tex} className={`opt ${cls}`} disabled={!!picked && !cls} onClick={() => settle(c)}>
                <span className="bubble">{k + 1}</span>
                <span className="grow"><Tex tex={c.tex} display={false} />{unit}</span>
                {cls === 'right' && <Icon name="check" size={22} color="var(--easy)" stroke={2.6} />}
                {cls === 'wrong' && <Icon name="close" size={22} color="var(--again)" stroke={2.6} />}
              </button>
            );
          })}
        </div>
      )}

      {picked && (
        <>
          <div className={`result ${ok ? 'right' : 'wrong'}`} role="status">
            <b>{ok ? '정답이에요' : '오답이에요'}</b>
            {!ok && picked.why && <span><RichText text={picked.why} /></span>}
            {!ok && typing && <span>정답은 <Tex tex={problem.answer.tex} display={false} />{unit}</span>}
          </div>
          <div className="card steps">
            <div className="nlabel">풀이</div>
            <div className="nformula"><Tex tex={drill.tex} /></div>
            {problem.steps.map((s, i) => <div key={i}><RichText text={s} /></div>)}
          </div>
          {!ok && card && (
            <button className="btn ghost" disabled={resent} onClick={() => { setResent(true); void grade(card.id, 1, 'drill', 0); }}>
              {resent ? '곧 복습에 다시 나와요' : '공식이 기억 안 났어요. 카드 다시 복습하기'}
            </button>
          )}
          <button ref={next} className="btn dark" onClick={onNext}>{nextLabel}</button>
        </>
      )}
    </div>
  );
}
