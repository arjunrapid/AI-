import all from "all-the-cities";

export type Place = { label: string; lat: number; lng: number };
type Raw = (typeof all)[number];
const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const countries = new Intl.DisplayNames(["en"], { type: "region" });

const byPopulation = [...all].sort((a, b) => b.population - a.population).map((c) => ({ c, key: fold(c.name) }));
// Names people type that the city list files under something else.
const ALIAS: Record<string, string> = { "new york": "new york city", nyc: "new york city", sf: "san francisco", bangalore: "bengaluru", "washington dc": "washington" };

function toPlace(c: Raw): Place {
  const region = c.country === "US" ? `${c.adminCode}, USA` : countries.of(c.country) ?? c.country;
  return { label: `${c.name}, ${region}`, lat: c.loc.coordinates[1], lng: c.loc.coordinates[0] };
}

export function suggestCities(text: string, limit = 6): Place[] {
  const typed = fold(text);
  if (typed.length < 2) return [];
  const want = ALIAS[typed] ?? typed;
  const out: Place[] = [];
  const seen = new Set<string>();
  for (const { c, key } of byPopulation) {
    const p = key.startsWith(want) || (typed.startsWith(key) && fold(toPlace(c).label).startsWith(typed)) ? toPlace(c) : null;
    if (!p || seen.has(p.label)) continue;
    seen.add(p.label);
    out.push(p);
    if (out.length >= limit) break;
  }
  return out;
}
/** The exact place a user picked, or the best match for what they typed. */
export function resolveCity(label: string): Place | null {
  const options = suggestCities(label, 6);
  return options.find((o) => fold(o.label) === fold(label)) ?? options[0] ?? null;
}
/** A city read off a page. Null unless the name and country both match. */
export function findCity(city: string, region: string, countryCode: string): Place | null {
  const name = ALIAS[fold(city)] ?? fold(city);
  if (!name) return null;
  const cc = countryCode.toUpperCase();
  const hits = byPopulation.filter((x) => x.key === name && (!cc || x.c.country === cc));
  const inRegion = hits.find((x) => x.c.adminCode === region.toUpperCase());
  // A US state that doesn't match means a different, smaller town. Don't guess a bigger one.
  const hit = inRegion ?? (cc === "US" && region ? undefined : hits[0]);
  return hit ? toPlace(hit.c) : null;
}
