import { lazy, Suspense, useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { defaultFilters, fullRange, isActive, ORBIT_PRESETS, RANGE_KEYS, selectionMask, type Filters } from './data/filters.ts';
import { loadCatalog, loadGroupIds, type LoadStage } from './data/load.ts';
import { GROUP_PRESETS } from './data/presets.ts';
import type { Catalog } from './data/types.ts';
import { LiveOrbits } from './scene/live.ts';
import type { TickMessage } from './workers/propagate.worker.ts';
import { ControlPanel } from './ui/ControlPanel.tsx';
import { fmtAgo, fmtDate } from './ui/format.ts';
import { InfoPanel } from './ui/InfoPanel.tsx';

// three.js is most of the bundle; load it alongside the data rather than before the UI.
const Scene = lazy(() => import('./scene/Scene.tsx').then((m) => ({ default: m.Scene })));

const STAGE_TEXT: Record<LoadStage, string> = {
  cache: 'Starting up…',
  live: 'Downloading the latest orbits from CelesTrak…',
  snapshot: 'CelesTrak is unreachable — loading saved data…',
};

function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const mq = matchMedia(query);
    const onChange = () => setMatches(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [query]);
  return matches;
}

export function App() {
  const live = useMemo(() => new LiveOrbits(), []);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [stage, setStage] = useState<LoadStage>('cache');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [filters, setFilters] = useState<Filters>(defaultFilters);
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [loadingPreset, setLoadingPreset] = useState<string | null>(null);
  const [hover, setHover] = useState<{ index: number; x: number; y: number } | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [flyTo, setFlyTo] = useState<{ index: number; nonce: number } | null>(null);
  const wide = useMediaQuery('(min-width: 720px)');
  const [panelOpen, setPanelOpen] = useState(wide);

  const sats = catalog?.sats ?? [];

  // Load the catalog once.
  useEffect(() => {
    let cancelled = false;
    loadCatalog((s) => !cancelled && setStage(s))
      .then((c) => !cancelled && setCatalog(c))
      .catch((e: unknown) => !cancelled && setError(e instanceof Error ? e.message : String(e)));
    return () => {
      cancelled = true;
    };
  }, []);

  // Propagate positions in a worker.
  useEffect(() => {
    if (!catalog) return;
    const worker = new Worker(new URL('./workers/propagate.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<TickMessage>) => live.apply(e.data);
    worker.postMessage({
      type: 'init',
      sats: catalog.sats.map(({ id, name, cospar, el }) => ({ id, name, cospar, el })),
    });
    return () => worker.terminate();
  }, [catalog, live]);

  // Filtering 20k objects is quick, but deferring keeps slider drags smooth.
  const deferred = useDeferredValue(filters);
  const filtering = isActive(deferred);
  const mask = useMemo(() => selectionMask(sats, deferred), [sats, deferred]);
  const matchCount = useMemo(() => mask.reduce((n, v) => n + v, 0), [mask]);

  const select = useCallback((index: number | null, fly = true) => {
    setSelected(index);
    if (index !== null && fly) setFlyTo({ index, nonce: performance.now() });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !(e.target instanceof HTMLInputElement)) setSelected(null);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);

  const onHover = useCallback((index: number | null, x: number, y: number) => {
    setHover((h) => (index === null ? (h ? null : h) : { index, x, y }));
  }, []);

  const changeFilters = (f: Filters) => {
    setActivePreset(null);
    setFilters(f);
  };

  const reset = () => {
    setActivePreset(null);
    setFilters(defaultFilters());
  };

  const onGroupPreset = async (key: string) => {
    if (activePreset === key) return reset();
    const preset = GROUP_PRESETS.find((g) => g.key === key);
    if (!preset) return;
    setNotice(null);
    try {
      let ids: Set<number> | undefined;
      if (preset.group) {
        setLoadingPreset(key);
        ids = await loadGroupIds(preset.group);
      }
      setFilters({ ...defaultFilters(), group: { label: preset.label, ids, namePrefix: preset.namePrefix } });
      setActivePreset(key);
    } catch {
      setNotice(`Couldn't load the ${preset.label} list from CelesTrak. Try again in a moment.`);
    } finally {
      setLoadingPreset(null);
    }
  };

  const onOrbitPreset = (key: string) => {
    if (activePreset === key) return reset();
    const base = defaultFilters();
    const ranges = { ...base.ranges };
    for (const k of RANGE_KEYS) ranges[k] = ORBIT_PRESETS[key].ranges[k] ?? fullRange(k);
    setFilters({ ...base, ranges });
    setActivePreset(key);
  };

  const hoveredSat = hover ? sats[hover.index] : null;
  const selectedSat = selected !== null ? sats[selected] : null;

  return (
    <div className="app">
      <Suspense fallback={null}>
        <Scene
          sats={sats}
          live={live}
          mask={mask}
          filtering={filtering}
          hovered={hover?.index ?? null}
          selected={selected}
          flyTo={flyTo}
          viewOffset={wide ? (panelOpen && catalog ? 178 : 0) - (selected !== null ? 168 : 0) : 0}
          onHover={onHover}
          onSelect={(i) => select(i, false)}
        />
      </Suspense>

      {catalog && (
        <ControlPanel
          sats={sats}
          filters={filters}
          filtering={filtering}
          matchCount={matchCount}
          activePreset={activePreset}
          loadingPreset={loadingPreset}
          open={panelOpen}
          onToggle={() => setPanelOpen((o) => !o)}
          onFilters={changeFilters}
          onGroupPreset={onGroupPreset}
          onOrbitPreset={onOrbitPreset}
          onReset={reset}
          onSearchPick={(i) => select(i)}
        />
      )}

      {selectedSat && selected !== null && (
        <InfoPanel
          key={selectedSat.id}
          sat={selectedSat}
          index={selected}
          live={live}
          onClose={() => setSelected(null)}
          onFocus={() => select(selected)}
        />
      )}

      {hoveredSat && hover && hover.index !== selected && (
        <div className="tooltip" style={{ transform: `translate(${hover.x + 14}px, ${hover.y + 14}px)` }} role="tooltip">
          <strong>{hoveredSat.name}</strong>
          <small>
            {hoveredSat.id} · {hoveredSat.owner}
          </small>
        </div>
      )}

      {catalog && (
        <footer className="status">
          <ul className="legend" aria-label="Legend">
            {filtering ? (
              <>
                <li className="legend--match">Matching</li>
                <li className="legend--dim">Other</li>
              </>
            ) : (
              <>
                <li className="legend--pay">Payload</li>
                <li className="legend--rb">Rocket body</li>
                <li className="legend--deb">Debris</li>
              </>
            )}
          </ul>
          <span className={`badge badge--${catalog.source}`}>
            {catalog.source === 'snapshot'
              ? `Offline data from ${fmtDate(catalog.fetchedAt)}`
              : `Orbits from CelesTrak · ${fmtAgo(catalog.fetchedAt)}`}
          </span>
        </footer>
      )}

      {notice && (
        <div className="toast" role="status">
          {notice}
          <button type="button" className="icon-button" onClick={() => setNotice(null)} aria-label="Dismiss">
            ×
          </button>
        </div>
      )}

      {!catalog && (
        <div className="loading" role="status">
          <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" width={64} height={64} />
          <h1>Eye of Horus</h1>
          <p>{error ? `Couldn't load satellite data: ${error}` : STAGE_TEXT[stage]}</p>
          {error && (
            <button type="button" className="button" onClick={() => location.reload()}>
              Try again
            </button>
          )}
        </div>
      )}
    </div>
  );
}
