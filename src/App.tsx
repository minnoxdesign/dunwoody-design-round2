import { useEffect, useState } from 'react';
import { go } from './lib/nav';
import Direction1 from './directions/d1';
import Direction2 from './directions/d2';
import Direction3 from './directions/d3';
import Direction4 from './directions/d4';
import Direction5 from './directions/d5';
import './styles/index.css';

const DIRECTIONS = [
  {
    n: 1,
    name: 'The Block',
    premise:
      'Every Dunwoody fact is one typed block with one fixed anatomy, so learning to read a single block teaches a resident to read every surface, and any block can be lifted out and shared on its own without losing its source.',
    bold: 'The universal block, and single-block sharing as the distribution mechanic.',
  },
  {
    n: 2,
    name: 'The Composed Day',
    premise:
      'Every surface is a composed page in time order, with when and due kept as separate facts, that empties as it is used and resurfaces what matters at the right moment.',
    bold: 'Finishable queues on Today, the now line, and the Friday Review.',
  },
  {
    n: 3,
    name: 'The Receipt',
    premise:
      'Every surface is the plain answer to the question a resident actually asked, set as readable prose with its proof attached at the claim, so citation, checked date, and basis become the visible furniture of the page.',
    bold: 'The receipt as the primary designed object on every surface.',
  },
  {
    n: 4,
    name: 'The Atlas',
    premise:
      'One persistent map of Dunwoody stays loaded underneath every surface, and time, deadlines, and changes appear only as filters and trays over that same geography.',
    bold: 'The map never unloads. Every other surface is a tray over it.',
  },
  {
    n: 5,
    name: 'The Broadsheet',
    premise:
      'Hierarchy, identity, and delight come only from type size, weight, tracking, rules, white space, and numbers set at full discipline, composed as ruled single columns on the phone and as a true multi column editorial grid on desktop.',
    bold: 'The days-left numeral as the headline. No drawings anywhere.',
  },
];

function Index() {
  return (
    <main className="round-index">
      <header className="round-index-head">
        <p className="round-index-kicker">Dunwoody Project · Phase 4R</p>
        <h1>Five designs for one Dunwoody</h1>
        <p className="round-index-sub">
          Five whole-site directions, each built on the identical real content set for the week of
          Monday, November 30, 2026. Design is the only variable.
        </p>
      </header>
      <ol className="round-index-list">
        {DIRECTIONS.map((d) => (
          <li key={d.n}>
            <button className="round-index-card" onClick={() => go(`/${d.n}`)}>
              <span className="round-index-num">{d.n}</span>
              <span className="round-index-body">
                <span className="round-index-name">{d.name}</span>
                <span className="round-index-premise">{d.premise}</span>
                <span className="round-index-bold">Bold move: {d.bold}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
      <footer className="round-index-foot">
        <p>
          Content: one shared source, checked November 28 to 30, 2026. Nothing invented, nothing
          padded. Where a source states no time, no time is shown.
        </p>
      </footer>
    </main>
  );
}

export default function App() {
  const [path, setPath] = useState(window.location.pathname);
  useEffect(() => {
    const onPop = () => setPath(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  switch (path) {
    case '/1': return <Direction1 />;
    case '/2': return <Direction2 />;
    case '/3': return <Direction3 />;
    case '/4': return <Direction4 />;
    case '/5': return <Direction5 />;
    default: return <Index />;
  }
}
