import { useEffect, useMemo, useState } from 'react';
import type { Go } from '../../App';
import { drillsForNote } from '../../lib/drills';
import { askStep, stepOf, STEP_NAMES, wholeTex } from '../../lib/formulas';
import { blankIndex, clozeTex, parseCloze } from '../../lib/notes';
import { useVocab } from '../../lib/store';
import type { Note } from '../../lib/types';
import { RichText, Tex } from '../../tex';
import { Icon } from '../../ui';

const STUCK_MS = 10_000;

/** Steps 1 to 3 for the given formulas. Each one comes back after the others, a step harder, until it is written from its name. */
export default function FormulaRun({ go, notes, group }: { go: Go; notes: Note[]; group: string }) {
  const { formulaStats, recordFormula } = useVocab();
  const [queue, setQueue] = useState(notes);
  const [turn, setTurn] = useState(0);
  const cur = queue[0];

  if (!cur) {
    return (
      <main className="page done">
        <div style={{ flex: 1 }} />
        <div className="big">{notes.length}</div>
        <h1 className="h1">이름만 보고 썼어요</h1>
        <p className="muted" style={{ margin: 0, lineHeight: 1.6 }}>마지막은 이름도 없이 백지에 쓰는 4단계예요.<br />바로 해도 되고, 내일 하면 더 오래 남아요.</p>
        <div style={{ flex: 1 }} />
        <button className="btn" onClick={() => go({ name: 'formulaHome' })}>공식 목차로</button>
        <button className="btn ghost" onClick={() => go({ name: 'formulaBlank', group })}>바로 백지에 써 보기</button>
      </main>
    );
  }

  const step = askStep(formulaStats, cur);
  const done = (ok: boolean) => {
    recordFormula(cur.id, step, ok);
    setQueue(([first, ...rest]) => (ok && step === 3 ? rest : [...rest, first]));
    setTurn((t) => t + 1);
    window.scrollTo(0, 0);
  };
  // each formula has three steps to pass
  const passed = notes.reduce((sum, n) => sum + (queue.includes(n) ? Math.min(3, stepOf(formulaStats, n.id)) - 1 : 3), 0);

  return (
    <main className="page">
      <div className="topbar">
        <button className="icon-btn" aria-label="닫기" onClick={() => go({ name: 'formulaHome' })}><Icon name="close" /></button>
        <div className="progress"><i style={{ width: `${(passed / (notes.length * 3)) * 100}%` }} /></div>
        <span className="count">{notes.length - queue.length}/{notes.length}</span>
      </div>
      <Ask key={turn} note={cur} step={step} tries={formulaStats[cur.id]?.n ?? 0} onDone={done} />
    </main>
  );
}

type Phase = 'ask' | 'answer' | 'rewrite' | 'recheck';

function Ask({ note, step: stepNow, tries, onDone }: { note: Note; step: 1 | 2 | 3; tries: number; onDone: (ok: boolean) => void }) {
  const [step] = useState(stepNow); // stays as asked, even if a sync changes the record meanwhile
  const [phase, setPhase] = useState<Phase>(step === 1 ? 'answer' : 'ask');
  const [stuck, setStuck] = useState(false);
  const cloze = useMemo(() => parseCloze(note.tex ?? ''), [note.tex]);
  const [hide] = useState(() => blankIndex(cloze, tries));
  // a worked example with numbers, where the formula has a 대입 문제
  const example = useMemo(() => (step === 1 ? drillsForNote(note.id)[0]?.make(Math.random) : undefined), [note.id, step]);
  const open = phase === 'answer' || phase === 'recheck';

  useEffect(() => {
    if (phase !== 'ask') return;
    const t = setTimeout(() => setStuck(true), STUCK_MS);
    return () => clearTimeout(t);
  }, [phase]);

  const main = () => {
    if (phase === 'ask') setPhase('answer');
    else if (phase === 'rewrite') setPhase('recheck');
    else if (phase === 'recheck') onDone(false);
    else if (step === 1) onDone(true);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'Space' || (e.key === 'Enter' && (e.target as HTMLElement)?.tagName !== 'BUTTON')) {
        e.preventDefault();
        main();
      } else if (phase === 'answer' && step > 1 && e.key === '1') setPhase('rewrite');
      else if (phase === 'answer' && step > 1 && e.key === '2') onDone(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const hint = phase === 'rewrite' ? '방금 본 식을 안 보고 종이에 한 번 써 보세요.'
    : stuck ? '10초가 지났어요. 안 떠오르면 답을 보고 다시 쓰는 편이 나아요.'
    : step === 2 ? '빈칸에 들어갈 것을 종이에 써 보세요.' : '종이에 식을 통째로 써 보세요.';

  return (
    <>
      <div className="ncard">
        <div className="tags"><span className="pill new">{step}단계 · {STEP_NAMES[step]}</span></div>
        <div className="nprompt">{note.prompt}</div>
        {open && <div className="nformula"><Tex tex={step === 2 && phase === 'answer' ? clozeTex(cloze, hide, true) : wholeTex(note.tex)} /></div>}
        {phase === 'ask' && step === 2 && <div className="nformula"><Tex tex={clozeTex(cloze, hide, false)} /></div>}
        {!open && <div className="hint" role="status">{hint}</div>}
        {open && (
          <div className="nback">
            {note.answer && <div><div className="nlabel">기호와 뜻</div><div className="nanswer">{note.answer}</div></div>}
            {note.reading && <div className="nbox"><div className="nlabel">기호 읽는 법</div><div>{note.reading}</div></div>}
            {example && (
              <div className="nbox fexample">
                <div className="nlabel">이렇게 써요</div>
                <div><b><RichText text={example.ask} /></b></div>
                {example.steps.map((s, i) => <div key={i}><RichText text={s} /></div>)}
              </div>
            )}
          </div>
        )}
      </div>
      {phase === 'answer' && step > 1 ? (
        <div className="grades two">
          <button className="g1" onClick={() => setPhase('rewrite')}><b>못 썼어요</b><span>덮고 한 번 써 보기</span></button>
          <button className="g3" onClick={() => onDone(true)}><b>맞게 썼어요</b><span>{step === 2 ? '3단계로' : '이 공식 통과'}</span></button>
        </div>
      ) : (
        <button className="btn" onClick={main}>{phase === 'ask' ? '답 보기' : phase === 'rewrite' ? '썼어요. 답 확인' : phase === 'recheck' ? '다음' : '이해했어요'}</button>
      )}
    </>
  );
}
