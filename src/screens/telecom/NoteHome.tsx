import { useMemo } from 'react';
import type { Go } from '../../App';
import { useVocab } from '../../lib/store';
import { deckOf, NOTE_DECKS, SUBJECTS, type Deck, type Note, type NoteDeck } from '../../lib/types';
import { Icon } from '../../ui';
import DeckSwitch from './DeckSwitch';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

/** Home of a note deck (통신 or 전자): only that deck's cards, drafts and progress. */
export default function NoteHome({ go, deck, setDeck }: { go: Go; deck: NoteDeck; setDeck: (d: Deck) => void }) {
  const all = useVocab();
  const { cards, streak, isMastered } = all;
  const label = NOTE_DECKS[deck].label;
  const mine = (list: Note[]) => list.filter((n) => deckOf(n.subject) === deck);
  const notes = useMemo(() => all.notes.filter((n) => deckOf(n.subject) === deck), [all.notes, deck]);
  const dueNotes = mine(all.dueNotes);
  const drafts = mine(all.drafts);
  const today = [...dueNotes, ...mine(all.newNotesToday)];
  const minutes = Math.max(1, Math.round(today.length * 0.4));
  const d = new Date();
  const count = (t: 'concept' | 'formula') => today.filter((n) => n.type === t).length;

  // one row per chapter, in subject order
  const chapters = useMemo(() => {
    const m = new Map<string, { subject: string; chapter: string; total: number; studied: number; mastered: number }>();
    for (const n of notes) {
      const k = `${n.subject}|${n.chapter}`;
      const r = m.get(k) ?? { subject: n.subject, chapter: n.chapter || '챕터 없음', total: 0, studied: 0, mastered: 0 };
      r.total++;
      if (cards.has(n.id)) r.studied++;
      if (isMastered(n.id)) r.mastered++;
      m.set(k, r);
    }
    return [...m.values()].sort((a, b) => SUBJECTS.indexOf(a.subject as never) - SUBJECTS.indexOf(b.subject as never));
  }, [notes, cards, isMastered]);

  return (
    <main className="page with-tabs">
      <div className="row">
        <div className="grow">
          <div className="small muted">{d.getMonth() + 1}월 {d.getDate()}일 {WEEKDAYS[d.getDay()]}요일 · 암기장</div>
          <h1 className="h1">오늘도 한 장씩</h1>
        </div>
        {streak > 0 && (
          <span className="chip" aria-label={`${streak}일 연속 학습`}>
            <Icon name="flame" size={16} color="#E8590C" />
            {streak}일 연속
          </span>
        )}
      </div>
      <DeckSwitch deck={deck} setDeck={setDeck} />

      <section className="hero" aria-label="오늘의 복습">
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <div className="grow" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span className="label">오늘의 복습 · {label}</span>
            <span className="big">{today.length}<span style={{ fontSize: 22, marginLeft: 4, fontFamily: 'var(--sans)' }}>장</span></span>
          </div>
          {today.length > 0 && <span className="pill" style={{ background: 'rgba(255,255,255,.1)', color: 'var(--hero-muted)' }}>약 {minutes}분</span>}
        </div>
        <div className="split three">
          <div><span className="label">복습</span><b style={{ fontSize: 20 }}>{dueNotes.length}</b></div>
          <div><span className="label">개념</span><b style={{ fontSize: 20 }}>{count('concept')}</b></div>
          <div><span className="label">공식</span><b style={{ fontSize: 20 }}>{count('formula')}</b></div>
        </div>
        <button className="btn" disabled={!today.length} onClick={() => go({ name: 'noteStudy', notes: today, title: '오늘의 복습' })}>
          {today.length ? <>카드로 복습 시작 <Icon name="arrowR" size={18} stroke={2.4} /></> : notes.length ? '오늘 복습을 모두 마쳤어요' : '카드를 추가하면 시작돼요'}
        </button>
      </section>

      {deck === 'telecom' && notes.length > 0 && (
        <button className="card link-card" onClick={() => go({ name: 'drillHome' })}>
          <span className="grow">
            <b>공식 대입 문제</b>
            <span className="small muted">외운 공식에 숫자를 넣어 풀어요. 숫자는 매번 바뀌어요.</span>
          </span>
          <Icon name="arrowR" size={18} stroke={2.4} />
        </button>
      )}

      {drafts.length > 0 && (
        <button className="card draft-banner" onClick={() => go({ name: 'noteReview' })}>
          <span className="grow">
            <b>검토할 카드 {drafts.length}장</b>
            <span className="small muted">강의 PDF에서 만든 초안이에요. 저장한 것만 복습에 나와요.</span>
          </span>
          <Icon name="arrowR" size={18} stroke={2.4} />
        </button>
      )}

      <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="row">
          <h2 className="h2 grow">챕터별 진도</h2>
          <button className="chip" style={{ border: 0 }} onClick={() => go({ name: 'noteEdit' })}><Icon name="plus" size={16} />카드 추가</button>
        </div>
        {chapters.length === 0 ? (
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <b>아직 {label} 카드가 없어요</b>
            <span className="small muted" style={{ lineHeight: 1.6 }}>강의에서 외울 개념은 질문과 내 말로 쓴 답으로, 공식은 가릴 부분을 [[ ]]로 감싸서 넣으면 카드가 돼요.</span>
          </div>
        ) : (
          <div className="list">
            {chapters.map((c) => (
              <button key={`${c.subject}|${c.chapter}`} className="item ch-row" onClick={() => go({ name: 'noteList', chapter: `${c.subject}|${c.chapter}` })}>
                <span className="pill">{c.subject}</span>
                <span className="grow" style={{ textAlign: 'left' }}>
                  <b style={{ fontSize: 15 }}>{c.chapter}</b>
                  <span className="bar" style={{ marginTop: 6 }}><i style={{ width: `${(c.studied / c.total) * 100}%` }} /></span>
                </span>
                <span className="small muted">{c.studied}/{c.total}{c.mastered ? ` · 암기 ${c.mastered}` : ''}</span>
              </button>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
