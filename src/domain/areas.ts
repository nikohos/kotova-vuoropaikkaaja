import type { Area } from './types';

// Karkeat koordinaatit kilometreinä (Kamppi = origo). Demossa riittää suuntaa-antava
// etäisyys; oikeassa järjestelmässä tähän tulisi reitityspalvelu (esim. HSL Digitransit).
const COORDS: Record<Area, [number, number]> = {
  Kamppi: [0, 0],
  Töölö: [-0.5, 1.5],
  Kallio: [1.5, 1.8],
  Pasila: [0.5, 3.5],
  Kalasatama: [2.8, 2.0],
  Herttoniemi: [5.5, 2.5],
  Itäkeskus: [8.5, 3.5],
  Vuosaari: [12, 4],
  Lauttasaari: [-3, -0.5],
  Munkkiniemi: [-3, 2.5],
};

/** Arvioitu siirtymäaika julkisilla: 8 min odotus/kävely + 2,5 min per km. */
export function travelMinutes(from: Area, to: Area): number {
  if (from === to) return 5;
  const [x1, y1] = COORDS[from];
  const [x2, y2] = COORDS[to];
  const km = Math.hypot(x2 - x1, y2 - y1);
  return Math.round(8 + km * 2.5);
}

export function formatTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}:${m.toString().padStart(2, '0')}`;
}

export function formatHours(hours: number): string {
  return hours.toLocaleString('fi-FI', { maximumFractionDigits: 1 }) + ' h';
}
