import { useMemo, useState } from 'react';
import type { Go } from '../../App';
import { formulaGroups, wholeTex } from '../../lib/formulas';
import { useVocab } from '../../lib/store';
import type { NoteDeck } from '../../lib/types';
import { Tex } from '../../tex';
import { Icon } from '../../ui';

/** Step 4: every formula of a lecture on an empty sheet of paper, then checked against the list. */
export default function FormulaBlank({ go, deck, group: key }: { go: Go; deck: NoteDeck; group: string }) {
  const { notes, recordBlankPage } = useVocab();
  const group = useMemo(() => formulaGroups(notes, deck).find((g) => g.key === key), [notes, deck, key]);
  const [names, setNames] = useState(false);
  const [checking, setChecking] = useState(false);
  const [written, setWritten] = useState<Set<string>>(new Set());
  const list = group?.notes ?? [];
  const home = () => go({ name: 'formulaHome' });

  const toggle = (id: string) =>
    setWritten((w) => {
      const next = new Set(w);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const save = () => {
    recordBlankPage(list.map((n) => n.id), written, names);
    const missed = list.filter((n) => !written.has(n.id));
    go(missed.length ? { name: 'formulaRun', notes: missed.slice(0, 5), group: key } : { name: 'formulaHome' });
  };

  return (
    <main className="page">
      <div className="topbar">
        <button className="icon-btn" aria-label="닫기" onClick={home}><Icon name="close" /></button>
        <h1 className="h2 grow">{group?.label} 백지에 쓰기</h1>
      </div>
      {!checking ? (
        <>
          <div className="ncard">
            <div className="tags"><span className="pill new">4단계 · 백지에 쓰기</span></div>
            <div className="nprompt">{group?.label}에서 배운 공식 {list.length}개를 빈 종이에 전부 써 보세요.</div>
            {names ? (
              <ol className="fnames">{list.map((n) => <li key={n.id}>{n.prompt}</li>)}</ol>
            ) : (
              <div className="hint">순서는 상관없어요. 어떤 공식이 있었는지 떠올리는 것부터 연습이에요.</div>
            )}
          </div>
          {!names && <button className="btn soft" onClick={() => setNames(true)}>막혔어요. 이름만 보기</button>}
          <button className="btn" onClick={() => { setChecking(true); window.scrollTo(0, 0); }}>다 썼어요. 맞춰 보기</button>
        </>
      ) : (
        <>
          <span className="muted small">종이와 비교해서 맞게 쓴 공식을 눌러 주세요.</span>
          <div className="options">
            {list.map((n) => {
              const on = written.has(n.id);
              return (
                <button key={n.id} className={`opt fcheck ${on ? 'right' : ''}`} aria-pressed={on} onClick={() => toggle(n.id)}>
                  <span className="grow">
                    <b>{n.prompt}</b>
                    <Tex tex={wholeTex(n.tex)} />
                  </span>
                  <span className="bubble">{on && <Icon name="check" size={16} stroke={3} />}</span>
                </button>
              );
            })}
          </div>
          {names && <span className="note">이름을 보고 썼으니 이번에는 3단계까지만 통과로 남아요.</span>}
          <button className="btn" onClick={save}>{written.size === list.length ? '전부 썼어요' : `${written.size}개 맞음. 빠진 공식 연습하기`}</button>
        </>
      )}
    </main>
  );
}
