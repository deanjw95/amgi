import { useState } from 'react';
import type { Go } from '../../App';
import { DRILL_LECTURES, DRILLS, drillsInUse, pickDrills } from '../../lib/drills';
import { useVocab } from '../../lib/store';
import { Icon } from '../../ui';

const LECTURES_KEY = 'drillLectures';
const COUNT = 10;

/** Pick lectures and start, or tap one formula to practise only that. */
export default function DrillHome({ go }: { go: Go }) {
  const { notes, drafts, drillStats } = useVocab();
  const [lectures, setLectures] = useState<number[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(LECTURES_KEY) ?? '') as number[];
      if (Array.isArray(saved) && saved.length) return saved;
    } catch { /* first visit */ }
    // lectures whose cards the learner has kept
    const kept = DRILL_LECTURES.filter((l) => notes.some((n) => n.subject === '통신' && n.lecture === l));
    return kept.length ? kept : DRILL_LECTURES.slice(0, 1);
  });
  const toggle = (l: number) => {
    const next = lectures.includes(l) ? lectures.filter((x) => x !== l) : [...lectures, l];
    if (!next.length) return;
    localStorage.setItem(LECTURES_KEY, JSON.stringify(next));
    setLectures(next);
  };
  const pool = drillsInUse(DRILLS, [...notes, ...drafts]).filter((d) => lectures.includes(d.lecture));

  return (
    <main className="page">
      <div className="topbar">
        <button className="icon-btn" aria-label="뒤로" onClick={() => go({ name: 'home' })}><Icon name="back" /></button>
        <h1 className="h2 grow">공식 대입 문제</h1>
      </div>
      <div className="filters" role="group" aria-label="강의">
        {DRILL_LECTURES.map((l) => <button key={l} aria-pressed={lectures.includes(l)} onClick={() => toggle(l)}>{l}강</button>)}
      </div>
      <button className="btn" disabled={!pool.length} onClick={() => go({ name: 'drill', drills: pickDrills(pool, drillStats, COUNT) })}>섞어서 {COUNT}문제 풀기 <Icon name="arrowR" size={18} stroke={2.4} /></button>
      <span className="note">안 풀어 본 공식과 지난번에 틀린 공식이 먼저 나와요. 아래에서 공식 하나만 골라 5문제를 풀 수도 있어요.</span>
      <div className="list drill-list">
        {pool.map((d) => {
          const s = drillStats[d.id];
          return (
            <button key={d.id} className="item" onClick={() => go({ name: 'drill', drills: Array(5).fill(d) })}>
              <span className="grow"><b style={{ fontSize: 15 }}>{d.name}</b> <span className="small muted">{d.lecture}강</span></span>
              <span className={`pill ${!s ? 'new' : s.run >= 3 ? 'good' : s.run === 0 ? 'leech' : ''}`}>{!s ? '안 풀어 봄' : s.run === 0 ? `지난번 틀림 · ${s.ok}/${s.n}` : `${s.ok}/${s.n} 맞힘`}</span>
            </button>
          );
        })}
      </div>
    </main>
  );
}
