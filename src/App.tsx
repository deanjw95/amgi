import { useEffect, useState } from 'react';
import { useVocab } from './lib/store';
import { setAccent } from './lib/audio';
import { applyTheme, readDeck, saveDeck } from './lib/theme';
import type { Drill } from './lib/drills';
import type { Deck, Entry, Note } from './lib/types';
import { Icon } from './ui';
import Home from './screens/Home';
import Study from './screens/Study';
import Quiz, { type QuizMode } from './screens/Quiz';
import Wrong from './screens/Wrong';
import Words from './screens/Words';
import AddWord from './screens/AddWord';
import Settings from './screens/Settings';
import Lookalike from './screens/Lookalike';
import NoteHome from './screens/telecom/NoteHome';
import NoteStudy from './screens/telecom/NoteStudy';
import NoteEdit from './screens/telecom/NoteEdit';
import NoteList from './screens/telecom/NoteList';
import NoteReview from './screens/telecom/NoteReview';
import DrillHome from './screens/telecom/DrillHome';
import DrillRun from './screens/telecom/DrillRun';
import FormulaHome from './screens/telecom/FormulaHome';
import FormulaRun from './screens/telecom/FormulaRun';
import FormulaBlank from './screens/telecom/FormulaBlank';
import FormulaMatch from './screens/telecom/FormulaMatch';

export type Route =
  | { name: 'home' }
  | { name: 'words'; filter?: string }
  | { name: 'wrong' }
  | { name: 'settings' }
  | { name: 'lookalike'; group?: string }
  | { name: 'add'; word?: string; back?: Route }
  | { name: 'study'; entries: Entry[]; title: string }
  | { name: 'quiz'; entries: Entry[]; title: string; mode?: QuizMode; pool?: Entry[] }
  | { name: 'noteList'; chapter?: string }
  | { name: 'noteReview' }
  | { name: 'noteEdit'; id?: string; back?: Route }
  | { name: 'noteStudy'; notes: Note[]; title: string }
  | { name: 'drillHome' }
  | { name: 'drill'; drills: Drill[] }
  | { name: 'formulaHome' }
  | { name: 'formulaRun'; notes: Note[]; group: string }
  | { name: 'formulaBlank'; group: string }
  | { name: 'formulaMatch'; drills: Drill[] };

export type Go = (r: Route) => void;

type Tab = { name: 'home' | 'words' | 'lookalike' | 'wrong' | 'settings' | 'noteList' | 'formulaHome'; label: string; icon: string };

const NOTE_TABS: Tab[] = [
  { name: 'home', label: '홈', icon: 'home' },
  { name: 'formulaHome', label: '공식', icon: 'steps' },
  { name: 'noteList', label: '카드', icon: 'book' },
  { name: 'settings', label: '설정', icon: 'gear' },
];

const TOEIC_TABS: Tab[] = [
  { name: 'home', label: '홈', icon: 'home' },
  { name: 'words', label: '단어장', icon: 'book' },
  { name: 'lookalike', label: '헷갈림', icon: 'twins' },
  { name: 'wrong', label: '오답노트', icon: 'alert' },
  { name: 'settings', label: '설정', icon: 'gear' },
];

export default function App() {
  const { ready, syncStatus, startSync, settings } = useVocab();
  useEffect(() => setAccent(settings.accent ?? 'us'), [settings.accent]);
  const [route, setRoute] = useState<Route>({ name: 'home' });
  const [deck, setDeckState] = useState<Deck>(readDeck);
  // each deck has its own colours: 토익 blue, 통신 orange and brown, 전자 green
  useEffect(() => {
    applyTheme(deck);
    const device = matchMedia('(prefers-color-scheme: dark)');
    const follow = () => applyTheme(deck); // the device switched between light and dark
    device.addEventListener('change', follow);
    return () => device.removeEventListener('change', follow);
  }, [deck]);
  const [nav, setNav] = useState(0); // remounts a screen on every navigation, even to the same screen
  const go: Go = (r) => {
    window.speechSynthesis?.cancel();
    setRoute(r);
    setNav((n) => n + 1);
    window.scrollTo(0, 0);
  };
  useEffect(() => {
    document.title = '암기장';
  }, []);
  const setDeck = (d: Deck) => {
    saveDeck(d);
    setDeckState(d);
    go({ name: 'home' });
  };

  // A "연결 링크" from another device: …/#sync=<key>
  useEffect(() => {
    const m = location.hash.match(/sync=([a-z0-9-]+)/i);
    if (!ready || !m) return;
    history.replaceState(null, '', location.pathname + location.search);
    if (syncStatus.on) return;
    if (confirm('다른 기기와 단어장을 동기화할까요? 두 기기의 기록이 합쳐져요.')) {
      startSync(m[1].toLowerCase(), false).then(
        () => alert('동기화를 켰어요.'),
        (e) => alert(e instanceof Error ? e.message : '연결하지 못했어요.')
      );
    }
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!ready) return <div className="app"><div className="page empty">불러오는 중…</div></div>;

  const TABS = deck === 'toeic' ? TOEIC_TABS : NOTE_TABS;
  const noteDeck = deck === 'toeic' ? 'telecom' : deck;
  const showTabs = TABS.some((t) => t.name === route.name);
  return (
    <div className="app">
      {route.name === 'home' && (deck === 'toeic' ? <Home go={go} deck={deck} setDeck={setDeck} /> : <NoteHome go={go} deck={deck} setDeck={setDeck} />)}
      {route.name === 'noteList' && <NoteList key={nav} go={go} deck={noteDeck} chapter={route.chapter} />}
      {route.name === 'noteReview' && <NoteReview go={go} deck={noteDeck} />}
      {route.name === 'noteEdit' && <NoteEdit key={nav} go={go} deck={noteDeck} id={route.id} back={route.back} />}
      {route.name === 'noteStudy' && <NoteStudy key={nav} go={go} notes={route.notes} title={route.title} />}
      {route.name === 'drillHome' && <DrillHome go={go} />}
      {route.name === 'drill' && <DrillRun key={nav} go={go} drills={route.drills} />}
      {route.name === 'formulaHome' && <FormulaHome key={nav} go={go} deck={noteDeck} />}
      {route.name === 'formulaRun' && <FormulaRun key={nav} go={go} notes={route.notes} group={route.group} />}
      {route.name === 'formulaBlank' && <FormulaBlank key={nav} go={go} deck={noteDeck} group={route.group} />}
      {route.name === 'formulaMatch' && <FormulaMatch key={nav} go={go} drills={route.drills} />}
      {route.name === 'words' && <Words go={go} initialFilter={route.filter} />}
      {route.name === 'wrong' && <Wrong go={go} />}
      {route.name === 'settings' && <Settings />}
      {route.name === 'lookalike' && <Lookalike go={go} initial={route.group} />}
      {route.name === 'add' && <AddWord key={nav} go={go} initialWord={route.word} back={route.back} />}
      {route.name === 'study' && <Study key={nav} go={go} entries={route.entries} title={route.title} />}
      {route.name === 'quiz' && <Quiz key={nav} go={go} entries={route.entries} title={route.title} initialMode={route.mode} pool={route.pool} />}
      {showTabs && (
        <div className="tabbar">
          <nav aria-label="메뉴" style={{ gridTemplateColumns: `repeat(${TABS.length}, minmax(0, 1fr))` }}>
            {TABS.map((t) => (
              <button key={t.name} aria-current={route.name === t.name ? 'page' : undefined} onClick={() => go({ name: t.name } as Route)}>
                <Icon name={t.icon} size={22} stroke={2} />
                {t.label}
              </button>
            ))}
          </nav>
        </div>
      )}
    </div>
  );
}
