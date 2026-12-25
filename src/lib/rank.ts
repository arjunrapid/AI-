import type { Parts } from "./types";

export const MIN_FIELD_FIT = 50;
const WEIGHTS: Parts = { field: 0.55, seniority: 0.2, distance: 0.15, deadline: 0.1 };

export function milesBetween(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2
    + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2;
  return Math.round(3958.8 * 2 * Math.asin(Math.sqrt(h)));
}
export const today = () => new Date().toISOString().slice(0, 10);
export function addDays(date: string, days: number) {
  return new Date(Date.parse(date + "T00:00:00Z") + days * 864e5).toISOString().slice(0, 10);
}
export const daysUntil = (date: string) => Math.round((Date.parse(date) - Date.parse(today())) / 864e5);
/** A real calendar date in YYYY-MM-DD, or null. "Rolling", "" and "2026-02-31" are all null. */
export function cleanDate(s: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const t = Date.parse(s + "T00:00:00Z");
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === s ? s : null;
}

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
export function score(o: {
  fieldFit: number; seniorityFit: number; remote: boolean; distanceMi: number | null; radiusMi: number; deadline: string | null; now?: string;
}) {
  const left = o.deadline ? Math.round((Date.parse(o.deadline) - Date.parse(o.now ?? today())) / 864e5) : null;
  const parts: Parts = {
    field: clamp(o.fieldFit),
    seniority: clamp(o.seniorityFit),
    distance: o.remote ? 100 : o.distanceMi === null ? 40 : clamp(100 - (50 * o.distanceMi) / Math.max(o.radiusMi, 1)),
    // Enough time to hear back is good. Under a week is tight. No date stays neutral.
    deadline: left === null ? 60 : left < 7 ? 40 : left <= 60 ? 100 : 75,
  };
  const total = (Object.keys(WEIGHTS) as (keyof Parts)[]).reduce((s, k) => s + parts[k] * WEIGHTS[k], 0);
  return { parts, total: Math.round(total) };
}
