import { useMemo, useState } from 'react';
import type { Go } from '../../App';
import { DRILLS, drillsInUse, pickDrills } from '../../lib/drills';
import { formulaGroups, pickFormulas, stepOf, STEP_NAMES, type Step } from '../../lib/formulas';
import { useVocab } from '../../lib/store';
import { deckOf, NOTE_DECKS, type NoteDeck } from '../../lib/types';
import { Icon } from '../../ui';

const lectureKey = (deck: NoteDeck) => `formulaLecture-${deck}`;

/** 공식 tab: one lecture's formulas by name only, each with how far its hints have been taken away. */
export default function FormulaHome({ go, deck }: { go: Go; deck: NoteDeck }) {
  const { notes, drafts, formulaStats, removeNote } = useVocab();
  const label = NOTE_DECKS[deck].label;
  const groups = useMemo(() => formulaGroups(notes, deck), [notes, deck]);
  const [picked, setPicked] = useState(() => localStorage.getItem(lectureKey(deck)));
  /** The formulas ticked for deleting, or null when the list is for practising. */
  const [doomed, setDoomed] = useState<Set<string> | null>(null);
  // the lecture used last, or the first one with something left to learn
  const group = groups.find((g) => g.key === picked) ?? groups.find((g) => g.notes.some((n) => stepOf(formulaStats, n.id) < 5)) ?? groups[0];

  if (!group) {
    const waiting = drafts.some((n) => n.type === 'formula' && deckOf(n.subject) === deck);
    return (
      <main className="page with-tabs">
        <h1 className="h1">{label} 공식 외우기</h1>
        <div className="empty">{waiting ? '검토함에서 공식 카드를 저장하면 여기에 나와요.' : `아직 ${label} 공식 카드가 없어요.`}</div>
        {waiting && <button className="btn" onClick={() => go({ name: 'noteReview' })}>검토함 열기</button>}
      </main>
    );
  }

  const choose = (key: string) => {
    localStorage.setItem(lectureKey(deck), key);
    setPicked(key);
    setDoomed(null);
  };
  const next = pickFormulas(group.notes, formulaStats);
  const ready = !next.length; // every formula can be written from its name
  const drills = group.subject === '통신' ? drillsInUse(DRILLS, [...notes, ...drafts]).filter((d) => d.lecture === group.lecture) : [];
  const tick = (id: string) =>
    setDoomed((d) => {
      const s = new Set(d);
      if (!s.delete(id)) s.add(id);
      return s;
    });
  const removeTicked = async () => {
    const gone = group.notes.filter((n) => doomed?.has(n.id));
    const what = gone.length === 1 ? `"${gone[0].prompt}" 공식을` : `공식 ${gone.length}개를`;
    if (!gone.length || !confirm(`${what} 지울까요? 카드 목록과 복습에서도 사라지고, 되돌릴 수 없어요.`)) return;
    setDoomed(null);
    for (const n of gone) await removeNote(n.id);
  };
  const done = group.notes.filter((n) => stepOf(formulaStats, n.id) === 5).length;

  return (
    <main className="page with-tabs">
      <h1 className="h1">{label} 공식 외우기</h1>
      {groups.length > 1 && (
        <div className="filters" role="group" aria-label="강의">
          {groups.map((g) => <button key={g.key} aria-pressed={g.key === group.key} onClick={() => choose(g.key)}>{g.label}</button>)}
        </div>
      )}

      <section className="card fsteps" aria-label="외우는 순서">
        <ol>
          {([1, 2, 3, 4] as const).map((s) => <li key={s}><span className="bubble">{s}</span>{STEP_NAMES[s]}</li>)}
        </ol>
        {ready
          ? <span className="small muted">1~3단계가 끝났어요. 이제 이름도 없이 백지에 써 보세요.</span>
          : <button className="btn" onClick={() => go({ name: 'formulaRun', notes: next, group: group.key })}>공식 {next.length}개 1~3단계 외우기 <Icon name="arrowR" size={18} stroke={2.4} /></button>}
        <button className={ready ? 'btn' : 'btn soft'} onClick={() => go({ name: 'formulaBlank', group: group.key })}>4단계 백지에 전부 써 보기</button>
      </section>

      {drills.length > 1 && (
        <button className="card link-card" onClick={() => go({ name: 'formulaMatch', drills: pickDrills(drills, {}, drills.length) })}>
          <span className="grow">
            <b>이 문제엔 어떤 공식?</b>
            <span className="small muted">문제만 보고 쓸 공식을 골라요. 계산은 안 해도 돼요.</span>
          </span>
          <Icon name="arrowR" size={18} stroke={2.4} />
        </button>
      )}

      <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="row">
          <h2 className="h2 grow">{group.label} 공식 목차</h2>
          {!doomed && <span className="small muted">다 외움 {done}/{group.notes.length}</span>}
          <button className="chip-btn" onClick={() => setDoomed(doomed ? null : new Set())}>{doomed ? '취소' : '지우기'}</button>
        </div>
        <div className="list drill-list">
          {group.notes.map((n) => {
            const s = stepOf(formulaStats, n.id);
            if (doomed) {
              const on = doomed.has(n.id);
              return (
                <button key={n.id} className="item fdoom" aria-pressed={on} onClick={() => tick(n.id)}>
                  <span className="bubble">{on && <Icon name="check" size={16} stroke={3} />}</span>
                  <b className="grow" style={{ fontSize: 15, lineHeight: 1.45 }}>{n.prompt}</b>
                </button>
              );
            }
            return (
              <button key={n.id} className="item" onClick={() => go({ name: 'formulaRun', notes: [n], group: group.key })}>
                <b className="grow" style={{ fontSize: 15, lineHeight: 1.45 }}>{n.prompt}</b>
                <StepDots step={s} fresh={!formulaStats[n.id]} />
              </button>
            );
          })}
        </div>
        {doomed ? (
          <div className="fdoom-bar">
            <button className="btn danger" disabled={!doomed.size} onClick={() => void removeTicked()}>{doomed.size ? `고른 공식 ${doomed.size}개 지우기` : '지울 공식을 골라 주세요'}</button>
          </div>
        ) : (
          <span className="note">목차에는 이름만 있어요. 이름을 보고 식이 떠오르는지 먼저 확인해 보세요. 누르면 그 공식만 연습해요.</span>
        )}
      </section>
    </main>
  );
}

function StepDots({ step, fresh }: { step: Step; fresh: boolean }) {
  const text = fresh ? '시작 전' : step === 5 ? '다 외움' : `${step}단계 차례`;
  return (
    <span className="sdots">
      <span aria-hidden="true">{[1, 2, 3, 4].map((i) => <i key={i} className={i < step ? 'on' : ''} />)}</span>
      <span className="small muted">{text}</span>
    </span>
  );
}
