import { useMemo, useState } from 'react';
import type { Go } from '../../App';
import { noteTag, parseCloze, clozeTex } from '../../lib/notes';
import { useVocab } from '../../lib/store';
import { deckOf, NOTE_DECKS, type NoteDeck } from '../../lib/types';
import { Tex } from '../../tex';
import { Icon } from '../../ui';

export default function NoteList({ go, deck, chapter }: { go: Go; deck: NoteDeck; chapter?: string }) {
  const { notes: all, cards, isMastered } = useVocab();
  const label = NOTE_DECKS[deck].label;
  const notes = useMemo(() => all.filter((n) => deckOf(n.subject) === deck), [all, deck]);
  const [q, setQ] = useState('');
  const [ch, setCh] = useState(chapter ?? '');
  const chapters = useMemo(() => [...new Set(notes.map((n) => `${n.subject}|${n.chapter}`))], [notes]);
  const shown = notes.filter((n) => {
    if (ch && `${n.subject}|${n.chapter}` !== ch) return false;
    if (!q.trim()) return true;
    const s = q.trim().toLowerCase();
    return [n.prompt, n.answer, n.tex, n.reading].some((x) => x?.toLowerCase().includes(s));
  });

  return (
    <main className="page with-tabs">
      <div className="row">
        <h1 className="h1 grow">{label} 카드</h1>
        <button className="chip" style={{ border: 0 }} onClick={() => go({ name: 'noteEdit' })}><Icon name="plus" size={16} />추가</button>
      </div>
      <input className="input" type="search" aria-label="카드 검색" placeholder="질문, 답, 공식으로 찾기" value={q} onChange={(e) => setQ(e.target.value)} />
      {chapters.length > 1 && (
        <div className="filters" role="group" aria-label="챕터">
          <button aria-pressed={!ch} onClick={() => setCh('')}>전체 {notes.length}</button>
          {chapters.map((c) => (
            <button key={c} aria-pressed={ch === c} onClick={() => setCh(c)}>{c.replace('|', ' · ')}</button>
          ))}
        </div>
      )}
      {shown.length === 0 ? (
        <div className="empty">{notes.length ? '맞는 카드가 없어요.' : `아직 ${label} 카드가 없어요.`}</div>
      ) : (
        <div className="list">
          {shown.map((n) => (
            <button key={n.id} className="item note-item" onClick={() => go({ name: 'noteEdit', id: n.id, back: { name: 'noteList', chapter: ch || undefined } })}>
              <span className="grow" style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span className="small muted">{noteTag(n)} · {n.type === 'formula' ? '공식' : '개념'}</span>
                <b style={{ fontSize: 15, lineHeight: 1.45 }}>{n.prompt}</b>
                {n.type === 'formula' && n.tex && <span className="nlist-tex"><Tex tex={clozeTex(parseCloze(n.tex), -1, true)} display={false} /></span>}
              </span>
              <span className={`pill ${isMastered(n.id) ? 'good' : cards.has(n.id) ? '' : 'new'}`}>{isMastered(n.id) ? '암기' : cards.has(n.id) ? '학습 중' : '새 카드'}</span>
            </button>
          ))}
        </div>
      )}
    </main>
  );
}
