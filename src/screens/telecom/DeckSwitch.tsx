import type { Deck } from '../../lib/types';

export default function DeckSwitch({ deck, setDeck }: { deck: Deck; setDeck: (d: Deck) => void }) {
  return (
    <div className="deck-switch" role="group" aria-label="덱">
      <button aria-pressed={deck === 'toeic'} onClick={() => setDeck('toeic')}>토익</button>
      <button aria-pressed={deck === 'telecom'} onClick={() => setDeck('telecom')}>통신</button>
      <button aria-pressed={deck === 'electronics'} onClick={() => setDeck('electronics')}>전자</button>
    </div>
  );
}
