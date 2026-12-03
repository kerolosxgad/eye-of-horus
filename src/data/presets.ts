/** Quick-link presets for well-known constellations, resolved from CelesTrak groups at click time. */
export interface GroupPreset {
  key: string;
  label: string;
  /** CelesTrak GROUP name whose NORAD ids define the set. */
  group?: string;
  /** Match by name instead (used for huge groups like Starlink, to avoid a second big download). */
  namePrefix?: string;
}

export const GROUP_PRESETS: GroupPreset[] = [
  { key: 'stations', label: 'Space stations', group: 'stations' },
  { key: 'gps', label: 'GPS', group: 'gps-ops' },
  { key: 'glonass', label: 'GLONASS', group: 'glo-ops' },
  { key: 'galileo', label: 'Galileo', group: 'galileo' },
  { key: 'beidou', label: 'BeiDou', group: 'beidou' },
  { key: 'weather', label: 'Weather', group: 'weather' },
  { key: 'resource', label: 'Earth observation', group: 'resource' },
  { key: 'starlink', label: 'Starlink', namePrefix: 'STARLINK' },
  { key: 'oneweb', label: 'OneWeb', namePrefix: 'ONEWEB' },
];

/** Readable names for common SATCAT owner codes. Unknown codes are shown as-is. */
export const OWNER_NAMES: Record<string, string> = {
  US: 'United States',
  PRC: 'China',
  CIS: 'Russia / CIS',
  UK: 'United Kingdom',
  JPN: 'Japan',
  IND: 'India',
  FR: 'France',
  GER: 'Germany',
  IT: 'Italy',
  ESA: 'European Space Agency',
  CA: 'Canada',
  SKOR: 'South Korea',
  SPN: 'Spain',
  TURK: 'Turkey',
  AUS: 'Australia',
  ISRA: 'Israel',
  BRAZ: 'Brazil',
  ARGN: 'Argentina',
  UAE: 'United Arab Emirates',
  SAUD: 'Saudi Arabia',
  EGYP: 'Egypt',
  ISS: 'International Space Station',
  FIN: 'Finland',
  NETH: 'Netherlands',
  LUXE: 'Luxembourg',
  SES: 'SES',
  ITSO: 'Intelsat',
  EUTE: 'Eutelsat',
  GLOB: 'Globalstar',
  IRID: 'Iridium',
  ORB: 'Orbcomm',
  O3B: 'O3b Networks',
  TBD: 'Unknown',
};

export const TYPE_LABELS = { PAY: 'Payload', 'R/B': 'Rocket body', DEB: 'Debris', UNK: 'Unknown' } as const;

export const ownerName = (code: string) => OWNER_NAMES[code] ?? code;
