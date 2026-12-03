import { useMemo, useState } from 'react';
import type { Sat } from '../data/types.ts';

const MAX_RESULTS = 8;

/** Matches by NORAD id (prefix), COSPAR id or name (substring), payloads first. */
export function searchSats(sats: readonly Sat[], query: string): number[] {
  const q = query.trim().toUpperCase();
  if (q.length < 2 && !/^\d+$/.test(q)) return [];
  const isId = /^\d+$/.test(q);
  const hits: number[] = [];
  for (let i = 0; i < sats.length; i++) {
    const s = sats[i];
    if (isId ? String(s.id).startsWith(q) : s.name.includes(q) || s.cospar.startsWith(q)) hits.push(i);
  }
  const rank = (i: number) => {
    const s = sats[i];
    if (isId) return String(s.id) === q ? 0 : 1;
    return (s.name === q ? 0 : s.name.startsWith(q) ? 1 : 2) + (s.type === 'PAY' ? 0 : 3);
  };
  return hits.sort((a, b) => rank(a) - rank(b) || sats[a].name.localeCompare(sats[b].name)).slice(0, MAX_RESULTS);
}

interface Props {
  sats: readonly Sat[];
  onPick: (index: number) => void;
}

export function Search({ sats, onPick }: Props) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const results = useMemo(() => searchSats(sats, query), [sats, query]);

  const choose = (i: number) => {
    onPick(i);
    setQuery('');
  };

  return (
    <div className="search" role="combobox" aria-expanded={results.length > 0} aria-haspopup="listbox">
      <input
        type="search"
        placeholder="Search name or NORAD ID…"
        value={query}
        aria-label="Search satellites by name or NORAD ID"
        aria-controls="search-results"
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') setActive((a) => Math.min(a + 1, results.length - 1));
          else if (e.key === 'ArrowUp') setActive((a) => Math.max(a - 1, 0));
          else if (e.key === 'Enter' && results[active] !== undefined) choose(results[active]);
          else if (e.key === 'Escape') setQuery('');
          else return;
          e.preventDefault();
        }}
      />
      {results.length > 0 && (
        <ul id="search-results" className="search__results" role="listbox">
          {results.map((i, k) => (
            <li
              key={sats[i].id}
              role="option"
              aria-selected={k === active}
              className={k === active ? 'is-active' : undefined}
              onMouseEnter={() => setActive(k)}
              onMouseDown={(e) => {
                e.preventDefault();
                choose(i);
              }}
            >
              <span>{sats[i].name}</span>
              <small>{sats[i].id}</small>
            </li>
          ))}
        </ul>
      )}
      {query.trim().length >= 2 && results.length === 0 && <p className="search__empty">No matches</p>}
    </div>
  );
}
