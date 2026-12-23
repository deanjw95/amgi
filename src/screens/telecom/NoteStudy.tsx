import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Go } from '../../App';
import { drillsForNote, type Drill } from '../../lib/drills';
import { blankIndex, clozeTex, noteTag, parseCloze } from '../../lib/notes';
import { shuffle } from '../../lib/quiz';
import { formatInterval, previewDue } from '../../lib/srs';
import { useVocab } from '../../lib/store';
import type { Grade, Note } from '../../lib/types';
import { Tex } from '../../tex';
import { Icon } from '../../ui';
import DrillCard from './DrillCard';

const LABELS: Record<Grade, string> = { 1: '다시', 2: '어려움', 3: '알맞음', 4: '쉬움' };
const REQUEUE_MS = 20 * 60_000;

export default function NoteStudy({ go, notes, title }: { go: Go; notes: Note[]; title: string }) {
  const { cards, settings, grade } = useVocab();
  const [queue, setQueue] = useState<Note[]>(() => shuffle(notes));
  const [idx, setIdx] = useState(0);
  const [back, setBack] = useState(false);
  const [drill, setDrill] = useState<{ drill: Drill; n: number } | null>(null); // 대입 문제 opened under the answer
  const [stats, setStats] = useState({ again: 0, ok: 0 });
  const shownAt = useRef(Date.now());
  const busy = useRef(false);

  const cur = queue[idx];
  const card = cur ? cards.get(cur.id) : undefined;
  const preview = useMemo(() => (cur ? previewDue(settings.retention, card) : null), [cur, card, settings.retention]);
  // the blank is picked when the card comes up, not after grading changes reps
  const [hide, setHide] = useState(-1);
  const cloze = useMemo(() => (cur?.type === 'formula' && cur.tex ? parseCloze(cur.tex) : null), [cur]);
  useEffect(() => {
    shownAt.current = Date.now();
    setHide(cloze ? blankIndex(cloze, card?.reps ?? 0) : -1);
  }, [idx]); // eslint-disable-line react-hooks/exhaustive-deps

  const answer = useCallback(
    async (g: Grade) => {
      if (!cur || busy.current) return;
      busy.current = true;
      const next = await grade(cur.id, g, 'card', Date.now() - shownAt.current);
      setStats((s) => (g === 1 ? { ...s, again: s.again + 1 } : { ...s, ok: s.ok + 1 }));
      if (next.due - Date.now() < REQUEUE_MS) setQueue((q) => [...q, cur]);
      setBack(false);
      setDrill(null);
      setIdx((i) => i + 1);
      busy.current = false;
    },
    [cur, grade]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!cur || drill || (e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        setBack((b) => !b);
      } else if (back && ['1', '2', '3', '4'].includes(e.key)) answer(Number(e.key) as Grade);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cur, back, answer, drill]);

  const close = <button className="icon-btn" aria-label="닫기" onClick={() => go({ name: 'home' })}><Icon name="close" /></button>;

  if (!notes.length) {
    return <main className="page"><div className="topbar">{close}</div><div className="empty">복습할 카드가 없어요.</div></main>;
  }

  if (!cur) {
    return (
      <main className="page done">
        <div style={{ flex: 1 }} />
        <div className="big">{stats.ok + stats.again}</div>
        <h1 className="h1">{title} 끝!</h1>
        <p className="muted" style={{ margin: 0, lineHeight: 1.6 }}>
          기억남 {stats.ok}번, 다시 {stats.again}번.
          <br />다음 복습 날짜는 카드마다 자동으로 잡혔어요.
        </p>
        <div style={{ flex: 1 }} />
        <button className="btn" onClick={() => go({ name: 'home' })}>홈으로</button>
      </main>
    );
  }

  const drills = drillsForNote(cur.id);
  const openDrill = () => setDrill((d) => ({ drill: drills[Math.floor(Math.random() * drills.length)], n: (d?.n ?? 0) + 1 }));

  return (
    <main className="page">
      <div className="topbar">
        {close}
        <div className="progress"><i style={{ width: `${(idx / queue.length) * 100}%` }} /></div>
        <span className="count">{idx + 1}/{queue.length}</span>
      </div>

      <button className="ncard" onClick={() => setBack((b) => !b)} aria-label={back ? '앞면 보기' : '답 보기'}>
        <div className="tags">
          <span className="pill new">{noteTag(cur)}</span>
          <span className="pill">{cur.type === 'formula' ? '공식' : '개념'}</span>
          {!card && <span className="pill review">새 카드</span>}
        </div>
        <div className="nprompt">{cur.prompt}</div>
        {cloze && <div className="nformula"><Tex tex={clozeTex(cloze, hide, back)} /></div>}
        {!back && <div className="hint">{cloze ? '빈칸을 떠올린 뒤 눌러서 확인' : '답을 떠올린 뒤 눌러서 확인'}</div>}
        {back && (
          <div className="nback">
            {cur.answer && (
              <div>
                <div className="nlabel">{cur.type === 'formula' ? '기호와 뜻' : '내 말로'}</div>
                <div className="nanswer">{cur.answer}</div>
              </div>
            )}
            {cur.reading && (
              <div className="nbox">
                <div className="nlabel">기호 읽는 법</div>
                <div>{cur.reading}</div>
              </div>
            )}
            {cur.quote && <div className="small muted" style={{ lineHeight: 1.6 }}>강의: “{cur.quote}”</div>}
          </div>
        )}
      </button>

      {back && drills.length > 0 && !drill && <button className="btn soft" onClick={openDrill}>숫자 넣어 풀어 보기</button>}
      {back && drill && <DrillCard key={drill.n} drill={drill.drill} nextLabel="숫자 바꿔 한 번 더" onNext={openDrill} />}

      {back ? (
        <div className="grades">
          {([1, 2, 3, 4] as Grade[]).map((g) => (
            <button key={g} className={`g${g}`} onClick={() => answer(g)}>
              <b>{LABELS[g]}</b>
              <span>{preview ? formatInterval(preview[g] - Date.now()) : ''}</span>
            </button>
          ))}
        </div>
      ) : (
        <button className="btn" onClick={() => setBack(true)}>답 보기</button>
      )}
      <div className="row" style={{ justifyContent: 'center' }}>
        <button className="chip" style={{ border: 0 }} onClick={() => go({ name: 'noteEdit', id: cur.id, back: { name: 'home' } })}><Icon name="pen" size={14} />이 카드 고치기</button>
      </div>
    </main>
  );
}
