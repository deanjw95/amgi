import { useMemo, useState } from 'react';
import type { Go } from '../../App';
import { DRILLS, type Drill } from '../../lib/drills';
import { formulaChoices } from '../../lib/formulas';
import { RichText, Tex } from '../../tex';
import { Icon } from '../../ui';

/** "이런 문제면 이 공식": pick the formula a problem calls for, without solving it. */
export default function FormulaMatch({ go, drills }: { go: Go; drills: Drill[] }) {
  const [i, setI] = useState(0);
  const [right, setRight] = useState(0);
  const cur = drills[i];

  if (!cur) {
    return (
      <main className="page done">
        <div style={{ flex: 1 }} />
        <div className="big">{right} / {drills.length}</div>
        <h1 className="h1">공식 고르기 끝!</h1>
        <div style={{ flex: 1 }} />
        <button className="btn" onClick={() => go({ name: 'drill', drills })}>이 공식들로 계산까지 풀기</button>
        <button className="btn ghost" onClick={() => go({ name: 'formulaHome' })}>공식 목차로</button>
      </main>
    );
  }
  return (
    <main className="page">
      <div className="topbar">
        <button className="icon-btn" aria-label="닫기" onClick={() => go({ name: 'formulaHome' })}><Icon name="close" /></button>
        <div className="progress"><i style={{ width: `${(i / drills.length) * 100}%` }} /></div>
        <span className="count">{i + 1}/{drills.length}</span>
      </div>
      <Question key={i} drill={cur} last={i + 1 === drills.length} onAnswer={(ok) => ok && setRight((n) => n + 1)} onNext={() => { setI(i + 1); window.scrollTo(0, 0); }} />
    </main>
  );
}

function Question({ drill, last, onAnswer, onNext }: { drill: Drill; last: boolean; onAnswer: (ok: boolean) => void; onNext: () => void }) {
  const problem = useMemo(() => drill.make(Math.random), [drill]);
  const choices = useMemo(() => formulaChoices(drill, DRILLS), [drill]);
  const [picked, setPicked] = useState<Drill | null>(null);
  return (
    <div className="drill">
      <div className="qcard">
        <span className="small muted">어떤 공식을 쓸까요?</span>
        <div className="ask"><RichText text={problem.ask} /></div>
      </div>
      <div className="options">
        {choices.map((c, k) => {
          const cls = !picked ? '' : c === drill ? 'right' : c === picked ? 'wrong' : '';
          return (
            <button key={c.id} className={`opt ${cls}`} disabled={!!picked} onClick={() => { setPicked(c); onAnswer(c === drill); }}>
              <span className="bubble">{k + 1}</span>
              <span className="grow">{c.name}</span>
              {cls === 'right' && <Icon name="check" size={22} color="var(--easy)" stroke={2.6} />}
              {cls === 'wrong' && <Icon name="close" size={22} color="var(--again)" stroke={2.6} />}
            </button>
          );
        })}
      </div>
      {picked && (
        <>
          <div className="card steps">
            <div className="nlabel">{drill.name}</div>
            <div className="nformula"><Tex tex={drill.tex} /></div>
            {problem.steps.map((s, i) => <div key={i}><RichText text={s} /></div>)}
          </div>
          <button className="btn dark" onClick={onNext}>{last ? '결과 보기' : '다음 문제'}</button>
        </>
      )}
    </div>
  );
}
