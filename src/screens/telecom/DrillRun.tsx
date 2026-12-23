import { useState } from 'react';
import type { Go } from '../../App';
import type { Drill } from '../../lib/drills';
import { Icon } from '../../ui';
import DrillCard, { readDrillMode, saveDrillMode, type DrillMode } from './DrillCard';

/** A 대입 문제 session. A missed formula comes back once at the end with other numbers. */
export default function DrillRun({ go, drills }: { go: Go; drills: Drill[] }) {
  const [queue, setQueue] = useState(drills);
  const [i, setI] = useState(0);
  const [results, setResults] = useState<{ drill: Drill; ok: boolean }[]>([]);
  const [mode, setModeState] = useState<DrillMode>(readDrillMode);
  const setMode = (m: DrillMode) => { saveDrillMode(m); setModeState(m); };
  const cur = queue[i];

  const done = (ok: boolean) => {
    setResults((r) => [...r, { drill: cur, ok }]);
    if (!ok && i < drills.length) setQueue((q) => [...q, cur]);
  };

  if (!cur) {
    const missed = [...new Set(results.filter((r) => !r.ok).map((r) => r.drill))];
    return (
      <main className="page">
        <div className="qcard center">
          <span className="muted small">공식 대입 문제</span>
          <span className="qword" style={{ color: 'var(--accent-ink)' }}>{results.filter((r) => r.ok).length} / {results.length}</span>
          <span className="muted">{missed.length ? '아래 공식에서 틀렸어요. 다음에 먼저 나와요.' : '전부 맞혔어요.'}</span>
        </div>
        {missed.length > 0 && <div className="list">{missed.map((d) => <div className="item" key={d.id}><b className="grow">{d.name}</b><span className="small muted">{d.lecture}강</span></div>)}</div>}
        <div style={{ flex: 1 }} />
        {missed.length > 0 && <button className="btn" onClick={() => go({ name: 'drill', drills: missed })}>틀린 공식만 다시</button>}
        <button className={missed.length ? 'btn soft' : 'btn'} onClick={() => go({ name: 'drillHome' })}>문제 더 고르기</button>
        <button className="btn ghost" onClick={() => go({ name: 'home' })}>홈으로</button>
      </main>
    );
  }

  return (
    <main className="page">
      <div className="topbar">
        <button className="icon-btn" aria-label="닫기" onClick={() => go({ name: 'drillHome' })}><Icon name="close" /></button>
        <div className="seg" role="group" aria-label="답하는 방법">
          <button aria-pressed={mode === 'choice'} onClick={() => setMode('choice')}>5지선다</button>
          <button aria-pressed={mode === 'typing'} onClick={() => setMode('typing')}>숫자 입력</button>
        </div>
        <span className="count">{i + 1}/{queue.length}</span>
      </div>
      <DrillCard key={i} drill={cur} mode={mode} onDone={done} onNext={() => { setI(i + 1); window.scrollTo(0, 0); }} nextLabel={i + 1 < queue.length ? '다음 문제' : '결과 보기'} />
    </main>
  );
}
