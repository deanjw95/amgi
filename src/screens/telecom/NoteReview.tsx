import { useMemo } from 'react';
import type { Go } from '../../App';
import { clozeTex, noteTag, parseCloze, similarNote } from '../../lib/notes';
import { useVocab } from '../../lib/store';
import { deckOf, type Note, type NoteDeck } from '../../lib/types';
import { Tex } from '../../tex';
import { Icon } from '../../ui';

/** 검토함: drafts made from a lecture PDF. Keep, edit first, or throw away. */
export default function NoteReview({ go, deck }: { go: Go; deck: NoteDeck }) {
  const { notes, drafts: all, acceptDrafts, removeNote } = useVocab();
  const drafts = useMemo(() => all.filter((n) => deckOf(n.subject) === deck), [all, deck]);
  const groups = useMemo(() => {
    const m = new Map<string, Note[]>();
    for (const n of drafts) m.set(noteTag(n), [...(m.get(noteTag(n)) ?? []), n]);
    return [...m];
  }, [drafts]);

  return (
    <main className="page">
      <div className="topbar">
        <button className="icon-btn" aria-label="뒤로" onClick={() => go({ name: 'home' })}><Icon name="back" /></button>
        <h1 className="h2 grow">검토함</h1>
        <span className="count">{drafts.length}장</span>
      </div>
      {drafts.length === 0 && (
        <>
          <div className="empty">검토할 카드가 없어요.</div>
          <button className="btn" onClick={() => go({ name: 'home' })}>홈으로</button>
        </>
      )}
      {groups.map(([tag, list]) => (
        <section key={tag} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="row">
            <h2 className="h2 grow" style={{ fontSize: 16 }}>{tag}</h2>
            <button
              className="chip" style={{ border: 0 }}
              onClick={() => confirm(`${tag} 초안 ${list.length}장을 모두 카드로 저장할까요?`) && void acceptDrafts(list.map((n) => n.id))}
            >모두 저장 {list.length}</button>
          </div>
          {list.map((n) => {
            const same = similarNote(n, notes);
            return (
              <article key={n.id} className="card draft">
                <span className="small muted">{n.type === 'formula' ? '공식' : '개념'}</span>
                <b style={{ lineHeight: 1.5 }}>{n.prompt}</b>
                {n.type === 'formula' && n.tex && <div className="nformula"><Tex tex={clozeTex(parseCloze(n.tex), -1, true)} /></div>}
                <div className="nanswer">{n.answer}</div>
                {n.reading && <div className="small muted">읽는 법: {n.reading}</div>}
                {n.quote && <div className="small muted" style={{ lineHeight: 1.6 }}>강의: “{n.quote}”</div>}
                {same && <div className="note">비슷한 카드가 이미 있어요: {same.prompt}</div>}
                <div className="acts">
                  <button className="btn ghost" onClick={() => void removeNote(n.id)}>버리기</button>
                  <button className="btn ghost" onClick={() => go({ name: 'noteEdit', id: n.id, back: { name: 'noteReview' } })}>고치기</button>
                  <button className="btn" onClick={() => void acceptDrafts([n.id])}>카드로 저장</button>
                </div>
              </article>
            );
          })}
        </section>
      ))}
    </main>
  );
}
