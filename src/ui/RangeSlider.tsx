import { useId, type CSSProperties } from 'react';
import type { Range, RangeSpec } from '../data/filters.ts';
import { fmtCompact } from './format.ts';

const RES = 1000;

/** Slider position (0..RES) → value, piecewise linear between evenly spaced stops. */
export function toValue(pos: number, spec: RangeSpec): number {
  const { stops, step } = spec;
  const segs = stops.length - 1;
  const f = (pos / RES) * segs;
  const i = Math.min(Math.floor(f), segs - 1);
  const v = stops[i] + (stops[i + 1] - stops[i]) * (f - i);
  return Math.round(v / step) * step;
}

/** Value → slider position, the inverse of toValue. */
export function toPos(value: number, spec: RangeSpec): number {
  const { stops } = spec;
  const segs = stops.length - 1;
  if (value <= stops[0]) return 0;
  if (value >= stops[segs]) return RES;
  let i = 0;
  while (i < segs - 1 && value > stops[i + 1]) i++;
  const f = i + (value - stops[i]) / (stops[i + 1] - stops[i]);
  return Math.round((f / segs) * RES);
}

interface Props {
  spec: RangeSpec;
  value: Range;
  onChange: (value: Range) => void;
}

export function RangeSlider({ spec, value, onChange }: Props) {
  const id = useId();
  const [lo, hi] = value;
  const min = spec.stops[0];
  const max = spec.stops[spec.stops.length - 1];
  const loPos = toPos(lo, spec);
  const hiPos = toPos(hi, spec);
  const any = lo === min && hi === max;
  const fmt = (v: number) => (spec.unit === '' ? String(v) : fmtCompact(v));
  const unit = spec.unit === '' || spec.unit === '°' ? spec.unit : ` ${spec.unit}`;
  const label = any
    ? 'Any'
    : lo === min
      ? `≤ ${fmt(hi)}${unit}`
      : hi === max
        ? `≥ ${fmt(lo)}${unit}`
        : `${fmt(lo)} – ${fmt(hi)}${unit}`;

  return (
    <div className={`range${any ? '' : ' range--active'}`}>
      <div className="range__head">
        <label htmlFor={`${id}-lo`}>{spec.label}</label>
        <output>{label}</output>
      </div>
      <div className="range__track" style={{ '--lo': `${loPos / 10}%`, '--hi': `${hiPos / 10}%` } as CSSProperties}>
        <input
          id={`${id}-lo`}
          type="range"
          min={0}
          max={RES}
          value={loPos}
          aria-label={`${spec.label} minimum`}
          aria-valuetext={fmt(lo)}
          onChange={(e) => {
            const pos = Math.min(Number(e.target.value), hiPos);
            onChange([pos === 0 ? min : toValue(pos, spec), hi]);
          }}
        />
        <input
          type="range"
          min={0}
          max={RES}
          value={hiPos}
          aria-label={`${spec.label} maximum`}
          aria-valuetext={fmt(hi)}
          onChange={(e) => {
            const pos = Math.max(Number(e.target.value), loPos);
            onChange([lo, pos === RES ? max : toValue(pos, spec)]);
          }}
        />
      </div>
      <div className="range__ticks" aria-hidden>
        {spec.stops.map((s) => (
          <span key={s}>{fmt(s)}</span>
        ))}
      </div>
    </div>
  );
}
