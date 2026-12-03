import { useEffect, useState } from 'react';
import { EARTH_RADIUS_KM } from '../data/orbit.ts';
import { ownerName, TYPE_LABELS } from '../data/presets.ts';
import type { Sat } from '../data/types.ts';
import type { LiveOrbits } from '../scene/live.ts';
import { fmtDate, fmtInt, fmtNum } from './format.ts';

/** Current altitude (km) and speed (km/s), refreshed every second. */
function useLiveState(live: LiveOrbits, index: number) {
  const [state, setState] = useState<{ alt: number; speed: number } | null>(null);
  useEffect(() => {
    const read = () => {
      const k = index * 3;
      const p = live.positions;
      const v = live.velocities;
      if (k + 2 >= p.length || (p[k] === 0 && p[k + 1] === 0 && p[k + 2] === 0)) return setState(null);
      const dt = live.dt();
      setState({
        alt: (Math.hypot(p[k] + v[k] * dt, p[k + 1] + v[k + 1] * dt, p[k + 2] + v[k + 2] * dt) - 1) * EARTH_RADIUS_KM,
        speed: Math.hypot(v[k], v[k + 1], v[k + 2]) * EARTH_RADIUS_KM,
      });
    };
    read();
    const t = setInterval(read, 1000);
    return () => clearInterval(t);
  }, [live, index]);
  return state;
}

interface Props {
  sat: Sat;
  index: number;
  live: LiveOrbits;
  onClose: () => void;
  onFocus: () => void;
}

export function InfoPanel({ sat, index, live, onClose, onFocus }: Props) {
  const now = useLiveState(live, index);
  const rows: [string, string][] = [
    ['NORAD ID', String(sat.id)],
    ['COSPAR ID', sat.cospar || '—'],
    ['Owner', ownerName(sat.owner) === sat.owner ? sat.owner : `${ownerName(sat.owner)} (${sat.owner})`],
    ['Type', TYPE_LABELS[sat.type]],
    ['Launched', fmtDate(sat.launch)],
    ['Period', `${fmtNum(sat.period, 1)} min`],
    ['Inclination', `${fmtNum(sat.inclination, 2)}°`],
    ['Apogee', `${fmtInt(sat.apogee)} km`],
    ['Perigee', `${fmtInt(sat.perigee)} km`],
    ['Radar size', sat.rcs === null ? '—' : `${fmtNum(sat.rcs, 2)} m²`],
    ['Elements from', fmtDate(sat.el.epoch)],
  ];

  return (
    <aside className="panel info" aria-label={`${sat.name} details`}>
      <header className="info__head">
        <div>
          <span className={`tag tag--${sat.type === 'R/B' ? 'rb' : sat.type.toLowerCase()}`}>{TYPE_LABELS[sat.type]}</span>
          <h2>{sat.name}</h2>
        </div>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Close details">
          <svg viewBox="0 0 16 16" aria-hidden>
            <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </button>
      </header>

      <div className="info__live" aria-live="polite">
        <div>
          <small>Altitude</small>
          <strong>{now ? `${fmtInt(now.alt)} km` : '—'}</strong>
        </div>
        <div>
          <small>Speed</small>
          <strong>{now ? `${fmtNum(now.speed, 2)} km/s` : '—'}</strong>
        </div>
      </div>

      <dl className="info__table">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>

      <div className="info__actions">
        <button type="button" className="button" onClick={onFocus}>
          Fly to
        </button>
        <a className="button button--ghost" href={`https://www.n2yo.com/satellite/?s=${sat.id}`} target="_blank" rel="noreferrer">
          N2YO ↗
        </a>
        <a
          className="button button--ghost"
          href={`https://celestrak.org/NORAD/elements/gp.php?CATNR=${sat.id}&FORMAT=TLE`}
          target="_blank"
          rel="noreferrer"
        >
          TLE ↗
        </a>
      </div>
    </aside>
  );
}
