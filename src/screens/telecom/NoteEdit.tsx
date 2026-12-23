import { useMemo, useState } from 'react';
import type { Go, Route } from '../../App';
import { clozeTex, parseCloze } from '../../lib/notes';
import { useVocab } from '../../lib/store';
import { deckOf, NOTE_DECKS, SUBJECTS, type Note, type NoteDeck, type Subject } from '../../lib/types';
import { Tex } from '../../tex';
import { Icon } from '../../ui';

/** Subject, chapter and lecture of the last card saved in each deck, to keep entering a lecture fast. */
const lastKey = (deck: NoteDeck) => (deck === 'telecom' ? 'noteLast' : `noteLast:${deck}`);

export default function NoteEdit({ go, deck, id, back }: { go: Go; deck: NoteDeck; id?: string; back?: Route }) {
  const { notes, drafts, addNotes, updateNote, removeNote } = useVocab();
  const cur = id ? [...notes, ...drafts].find((n) => n.id === id) : undefined;
  const last = useMemo(() => {
    try {
      const x = JSON.parse(localStorage.getItem(lastKey(deck)) ?? '{}') as Partial<Note>;
      return x.subject && deckOf(x.subject) === deck ? x : {};
    } catch {
      return {};
    }
  }, [deck]);
  const [type, setType] = useState<Note['type']>(cur?.type ?? 'concept');
  const [subject, setSubject] = useState<Subject>(cur?.subject ?? last.subject ?? NOTE_DECKS[deck].subjects[0]);
  const [chapter, setChapter] = useState(cur?.chapter ?? last.chapter ?? '');
  const [lecture, setLecture] = useState(String(cur?.lecture ?? last.lecture ?? ''));
  const [prompt, setPrompt] = useState(cur?.prompt ?? '');
  const [answer, setAnswer] = useState(cur?.answer ?? '');
  const [tex, setTex] = useState(cur?.tex ?? '');
  const [reading, setReading] = useState(cur?.reading ?? '');
  const [quote, setQuote] = useState(cur?.quote ?? '');
  const [saved, setSaved] = useState(0);
  const [err, setErr] = useState('');

  const chapters = useMemo(() => [...new Set(notes.filter((n) => n.subject === subject).map((n) => n.chapter))].filter(Boolean), [notes, subject]);
  const cloze = useMemo(() => parseCloze(tex), [tex]);
  const leave = () => go(back ?? { name: 'noteList' });

  const save = async () => {
    setErr('');
    if (!prompt.trim()) return setErr(type === 'formula' ? '공식 이름을 적어 주세요.' : '질문을 적어 주세요.');
    if (type === 'concept' && !answer.trim()) return setErr('답을 내 말로 적어 주세요.');
    if (type === 'formula' && !cloze.blanks.length) return setErr('수식에서 가릴 부분을 [[ ]]로 감싸 주세요. 예: B = 2([[\\Delta f]] + f_m)');
    const n = Number(lecture);
    const data = {
      type, subject, chapter: chapter.trim(), lecture: Number.isFinite(n) && n > 0 ? Math.round(n) : undefined,
      prompt: prompt.trim(), answer: answer.trim(), tex: type === 'formula' ? tex.trim() : undefined,
      reading: reading.trim() || undefined, quote: quote.trim() || undefined,
    };
    localStorage.setItem(lastKey(deckOf(subject)), JSON.stringify({ subject, chapter: data.chapter, lecture: data.lecture }));
    if (cur) {
      await updateNote(cur.id, { ...data, draft: undefined });
      return leave();
    }
    await addNotes([{ ...data, source: 'user' }]);
    setPrompt(''); setAnswer(''); setTex(''); setReading(''); setQuote('');
    setSaved((s) => s + 1);
  };

  return (
    <main className="page">
      <div className="topbar">
        <button className="icon-btn" aria-label="뒤로" onClick={leave}><Icon name="back" /></button>
        <h1 className="h2 grow">{cur?.draft ? '초안 고치기' : cur ? '카드 고치기' : `${NOTE_DECKS[deck].label} 카드 추가`}</h1>
        {saved > 0 && <span className="pill good">{saved}장 저장함</span>}
      </div>

      <div className="seg" role="group" aria-label="카드 종류" style={{ flex: 'none' }}>
        <button aria-pressed={type === 'concept'} onClick={() => setType('concept')}>개념</button>
        <button aria-pressed={type === 'formula'} onClick={() => setType('formula')}>공식 빈칸</button>
      </div>

      <div className="row" style={{ gap: 8, alignItems: 'flex-end' }}>
        <div className="field" style={{ flex: '0 0 96px' }}>
          <label htmlFor="n-subject">과목</label>
          <select id="n-subject" className="input" value={subject} onChange={(e) => setSubject(e.target.value as Subject)}>
            {SUBJECTS.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div className="field grow">
          <label htmlFor="n-chapter">챕터</label>
          <input id="n-chapter" className="input" list="n-chapters" value={chapter} onChange={(e) => setChapter(e.target.value)} placeholder="Ch1 신호와 시스템" />
          <datalist id="n-chapters">{chapters.map((c) => <option key={c} value={c} />)}</datalist>
        </div>
        <div className="field" style={{ flex: '0 0 72px' }}>
          <label htmlFor="n-lecture">강</label>
          <input id="n-lecture" className="input" inputMode="numeric" value={lecture} onChange={(e) => setLecture(e.target.value.replace(/[^0-9]/g, ''))} placeholder="1" />
        </div>
      </div>

      <div className="field">
        <label htmlFor="n-prompt">{type === 'formula' ? '공식 이름' : '질문'}</label>
        <input id="n-prompt" className="input" value={prompt} onChange={(e) => setPrompt(e.target.value)}
          placeholder={type === 'formula' ? '카슨 법칙 (FM 대역폭)' : '에너지 신호와 전력 신호의 차이는?'} />
      </div>

      {type === 'formula' && (
        <div className="field">
          <label htmlFor="n-tex">수식 (TeX, 가릴 부분은 [[ ]])</label>
          <textarea id="n-tex" className="input mono" rows={2} value={tex} onChange={(e) => setTex(e.target.value)} placeholder="B = 2([[\Delta f]] + [[f_m]])" spellCheck={false} autoCapitalize="off" />
          {tex.trim() && <div className="card nformula" aria-label="미리보기"><Tex tex={clozeTex(cloze, -1, true)} /></div>}
          <span className="note">빈칸이 여러 개면 복습할 때마다 하나씩 돌아가며 가려요. 자주 쓰는 기호: \Delta \omega \pi \theta \alpha \frac{"{a}{b}"} x^2 f_m \log_2 \sqrt{"{x}"}</span>
        </div>
      )}

      <div className="field">
        <label htmlFor="n-answer">{type === 'formula' ? '기호와 뜻, 단위, 자주 틀리는 곳' : '답 (내 말로)'}</label>
        <textarea id="n-answer" className="input" rows={4} value={answer} onChange={(e) => setAnswer(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="n-reading">기호 읽는 법 (선택)</label>
        <input id="n-reading" className="input" value={reading} onChange={(e) => setReading(e.target.value)} placeholder="ω₀t = 오메가 영 티" />
      </div>
      <div className="field">
        <label htmlFor="n-quote">강의에서 한 말 (선택)</label>
        <input id="n-quote" className="input" value={quote} onChange={(e) => setQuote(e.target.value)} />
      </div>

      {err && <div className="error">{err}</div>}
      <button className="btn" onClick={save}>{cur?.draft ? '고친 대로 카드로 저장' : cur ? '저장' : '저장하고 다음 카드'}</button>
      {cur && !cur.draft && (
        <button className="btn danger" onClick={async () => { if (confirm('이 카드를 지울까요? 복습 기록도 함께 지워져요.')) { await removeNote(cur.id); leave(); } }}>카드 지우기</button>
      )}
    </main>
  );
}
