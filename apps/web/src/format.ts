import type { Lang } from './i18n';

export function km(meters: number, lang: Lang): string {
  const n = (meters / 1000).toLocaleString(lang === 'th' ? 'th-TH' : 'en-US', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
  return lang === 'th' ? `${n} กม.` : `${n} km`;
}

export function minutes(seconds: number | null, lang: Lang): string {
  if (seconds === null) return '—';
  const total = Math.round(seconds / 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (lang === 'th') return h > 0 ? `${h} ชม. ${m} นาที` : `${m} นาที`;
  return h > 0 ? `${h} h ${m} min` : `${m} min`;
}

export function usd(n: number): string {
  return `$${n.toFixed(2)}`;
}

export function dateTime(iso: string, lang: Lang): string {
  return new Date(iso).toLocaleString(lang === 'th' ? 'th-TH' : 'en-GB', { timeZone: 'Asia/Bangkok', dateStyle: 'medium', timeStyle: 'short' });
}

export function todayBangkok(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

export function daysAgoBangkok(days: number): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit' }).format(
    new Date(Date.now() - days * 86_400_000),
  );
}

/** Google Maps URL for turn-by-turn navigation (no key needed). */
export function googleMapsDirectionsUrl(points: { latitude: number; longitude: number }[]): string {
  const ll = (p: { latitude: number; longitude: number }) => `${p.latitude},${p.longitude}`;
  const origin = points[0]!;
  const destination = points[points.length - 1]!;
  const waypoints = points.slice(1, -1).map(ll).join('|');
  const q = new URLSearchParams({ api: '1', origin: ll(origin), destination: ll(destination), travelmode: 'driving' });
  if (waypoints) q.set('waypoints', waypoints);
  return `https://www.google.com/maps/dir/?${q}`;
}
