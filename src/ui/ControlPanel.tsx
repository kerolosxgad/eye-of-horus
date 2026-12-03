import { useMemo } from 'react';
import { ORBIT_PRESETS, RANGE_KEYS, RANGES, type Filters } from '../data/filters.ts';
import { GROUP_PRESETS, ownerName, TYPE_LABELS } from '../data/presets.ts';
import type { ObjectType, Sat } from '../data/types.ts';
import { fmtInt } from './format.ts';
import { RangeSlider } from './RangeSlider.tsx';
import { Search } from './Search.tsx';

const QUICK_OWNERS = 6;
const TYPES: [ObjectType, string][] = [
  ['PAY', 'Payloads'],
  ['R/B', 'Rockets'],
  ['DEB', 'Debris'],
];

interface Props {
  sats: readonly Sat[];
  filters: Filters;
  filtering: boolean;
  matchCount: number;
  activePreset: string | null;
  loadingPreset: string | null;
  open: boolean;
  onToggle: () => void;
  onFilters: (f: Filters) => void;
  onGroupPreset: (key: string) => void;
  onOrbitPreset: (key: string) => void;
  onReset: () => void;
  onSearchPick: (index: number) => void;
}

export function ControlPanel(p: Props) {
  const { sats, filters, onFilters } = p;

  const owners = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of sats) counts.set(s.owner, (counts.get(s.owner) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1]);
  }, [sats]);

  const set = (patch: Partial<Filters>) => onFilters({ ...filters, ...patch });

  return (
    <aside className={`panel controls${p.open ? ' is-open' : ''}`} aria-label="Filters">
      <header className="controls__head">
        <button type="button" className="brand" onClick={p.onToggle} aria-expanded={p.open} aria-controls="controls-body">
          <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" width={30} height={30} />
          <span>
            <strong>Eye of Horus</strong>
            <small>
              {p.filtering
                ? `${fmtInt(p.matchCount)} of ${fmtInt(sats.length)} highlighted`
                : `${fmtInt(sats.length)} objects tracked`}
            </small>
          </span>
          <svg className="brand__chevron" viewBox="0 0 16 16" aria-hidden>
            <path d="M4 10l4-4 4 4" fill="none" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </button>
      </header>

      <div className="controls__body" id="controls-body">
        <Search sats={sats} onPick={p.onSearchPick} />

        <section>
          <h2>Constellations</h2>
          <div className="chips">
            {GROUP_PRESETS.map((g) => (
              <button
                key={g.key}
                type="button"
                className="chip"
                aria-pressed={p.activePreset === g.key}
                aria-busy={p.loadingPreset === g.key}
                onClick={() => p.onGroupPreset(g.key)}
              >
                {g.label}
              </button>
            ))}
          </div>
        </section>

        <section>
          <h2>Orbit</h2>
          <div className="chips">
            {Object.entries(ORBIT_PRESETS).map(([key, o]) => (
              <button
                key={key}
                type="button"
                className="chip"
                aria-pressed={p.activePreset === key}
                onClick={() => p.onOrbitPreset(key)}
              >
                {o.label}
              </button>
            ))}
          </div>
        </section>

        <section>
          <h2>Owner</h2>
          <div className="chips">
            {owners
              .filter(([code]) => code !== 'TBD')
              .slice(0, QUICK_OWNERS)
              .map(([code]) => (
              <button
                key={code}
                type="button"
                className="chip"
                title={ownerName(code)}
                aria-pressed={filters.owner === code}
                onClick={() => set({ owner: filters.owner === code ? null : code })}
              >
                {code}
              </button>
            ))}
          </div>
          <select
            value={filters.owner ?? ''}
            onChange={(e) => set({ owner: e.target.value || null })}
            aria-label="Owner or country"
          >
            <option value="">All owners</option>
            {owners.map(([code, n]) => (
              <option key={code} value={code}>
                {ownerName(code)}
                {ownerName(code) !== code ? ` (${code})` : ''} · {fmtInt(n)}
              </option>
            ))}
          </select>
        </section>

        <section>
          <h2>Type</h2>
          <div className="segmented" role="group" aria-label="Object type">
            <button type="button" aria-pressed={filters.type === null} onClick={() => set({ type: null })}>
              All
            </button>
            {TYPES.map(([t, label]) => (
              <button
                key={t}
                type="button"
                title={TYPE_LABELS[t]}
                aria-pressed={filters.type === t}
                onClick={() => set({ type: t })}
              >
                {label}
              </button>
            ))}
          </div>
        </section>

        <section className="ranges">
          {RANGE_KEYS.map((k) => (
            <RangeSlider
              key={k}
              spec={RANGES[k]}
              value={filters.ranges[k]}
              onChange={(v) => set({ ranges: { ...filters.ranges, [k]: v } })}
            />
          ))}
        </section>

        <footer className="controls__foot">
          <button type="button" className="button" onClick={p.onReset} disabled={!p.filtering}>
            Reset filters
          </button>
          <a href="https://github.com/kerolosxgad/" target="_blank" rel="noreferrer">
            Made by Kerolos Gad
          </a>
        </footer>
      </div>
    </aside>
  );
}
