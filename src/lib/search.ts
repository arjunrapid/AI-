import { getAi, isDemo, type Ai } from "./ai";
import { findCity } from "./cities";
import { newId } from "./crypto";
import { one, q } from "./db";
import { isSafeUrl, readPage, type Page, type PageReader } from "./page";
import { addDays, cleanDate, MIN_FIELD_FIT, milesBetween, score, today } from "./rank";
import type { Opportunity, PageFacts, Profile } from "./types";

export const FREE_MATCHES = 3;
export const DAILY_SEARCHES = { free: 1, pro: 10 };
const BUDGET_MS = 270_000; // hosting stops background work at 300 seconds
const STALE = "6 minutes";

export type Found = Pick<Opportunity, "url" | "name" | "kind" | "organizer" | "summary" | "remote" | "place" | "distance_mi" | "deadline"
  | "contact_email" | "apply_url" | "quote" | "reasons" | "score" | "parts">;

const squash = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
export function normalizeUrl(raw: string) {
  const u = new URL(raw);
  u.hash = "";
  for (const k of [...u.searchParams.keys()]) if (/^(utm_|fbclid|gclid|ref$)/.test(k)) u.searchParams.delete(k);
  return u.href.replace(/\/$/, "");
}

/** The gate between what the AI says about a page and what a user sees. Null means it doesn't pass. */
export function check(f: PageFacts, page: Page, p: Profile, now = today()): Found | null {
  if (!f.isOpenCall || f.chargesJudges || f.fieldFit < MIN_FIELD_FIT) return null;
  const quote = f.quote.trim();
  if (squash(quote).length < 12 || !squash(page.text).includes(squash(quote))) return null;
  const deadline = cleanDate(f.deadline);
  if (deadline && deadline < now) return null;

  let place = "Online";
  let distanceMi: number | null = null;
  if (f.remote ? !p.remote : !p.in_person) return null;
  if (!f.remote) {
    const at = f.city ? findCity(f.city, f.region, f.countryCode) : null;
    if (at && p.lat !== null && p.lng !== null) {
      distanceMi = milesBetween({ lat: p.lat, lng: p.lng }, at);
      if (distanceMi > p.radius_mi) return null;
    }
    place = at?.label ?? (f.city || "Location not stated");
  }
  const email = f.contactEmail.trim().toLowerCase();
  const contact = page.emails.includes(email) ? email : null;
  const apply = page.links.includes(f.applyUrl) && isSafeUrl(f.applyUrl) ? f.applyUrl : null;
  const s = score({ fieldFit: f.fieldFit, seniorityFit: f.seniorityFit, remote: f.remote, distanceMi, radiusMi: p.radius_mi, deadline, now });
  return {
    url: normalizeUrl(page.url), name: f.name.slice(0, 200), kind: f.kind, organizer: f.organizer.slice(0, 200), summary: f.summary.slice(0, 600),
    remote: f.remote, place, distance_mi: distanceMi, deadline, contact_email: contact, apply_url: apply, quote: quote.slice(0, 500),
    reasons: [f.fieldReason, f.seniorityReason].filter(Boolean), score: s.total, parts: s.parts,
  };
}

/** Creates the search row. Throws a message fit to show the user when they can't start one. */
export async function beginSearch(userId: string, plan: "free" | "pro") {
  await expireStale(userId);
  const used = await one<{ n: number }>(
    "select count(*)::int n from searches where user_id=$1 and status <> 'failed' and created_at > now() - interval '24 hours'", [userId]);
  if (used!.n >= DAILY_SEARCHES[plan]) {
    throw new Error(plan === "free" ? "The free plan includes one search a day. Try again tomorrow, or upgrade for more."
      : `You've used today's ${DAILY_SEARCHES.pro} searches. Try again tomorrow.`);
  }
  // Every search costs money, so one ceiling covers all accounts together.
  const all = await one<{ n: number }>("select count(*)::int n from searches where created_at > now() - interval '24 hours'");
  if (all!.n >= Number(process.env.MAX_DAILY_SEARCHES || 200)) throw new Error("We're at capacity for today. Please try again tomorrow.");
  const id = newId();
  const made = await q("insert into searches(id,user_id,demo) values ($1,$2,$3) on conflict do nothing returning id", [id, userId, isDemo()]);
  if (!made.length) throw new Error("A search is already running.");
  return id;
}
/** A server restart can kill a search part-way. Report that instead of spinning forever. */
export async function expireStale(userId: string) {
  await q(`update searches set status='failed', error='The search was interrupted. Please start it again.'
    where user_id=$1 and status='running' and updated_at < now() - interval '${STALE}'`, [userId]);
}

export async function runSearch(id: string, userId: string, deps?: { ai: Ai; read: PageReader }) {
  const started = Date.now();
  const set = (sql: string, params: unknown[] = []) => q(`update searches set ${sql}, updated_at=now() where id=$1 and status='running'`, [id, ...params]);
  try {
    const demo = !deps && isDemo();
    const ai = deps?.ai ?? (await getAi());
    const read = deps?.read ?? (demo ? (await import("./demo")).demoReader : readPage);
    const p = await one<Profile>("select * from profiles where user_id=$1", [userId]);
    if (!p) throw new Error("No profile");

    const seen = await q<{ url: string }>("select url from opportunities where user_id=$1 and status <> 'new' and not demo", [userId]);
    const urls = [...new Set((await ai.findCandidates(p, seen.map((s) => s.url))).filter(isSafeUrl).map(normalizeUrl))];
    await set("stage='checking', candidates=$2", [urls.length]);

    const found = new Map<string, Found>();
    const errors: unknown[] = [];
    const queue = [...urls];
    const worker = async () => {
      for (let url = queue.shift(); url && Date.now() - started < BUDGET_MS - 60_000; url = queue.shift()) {
        try {
          const page = await read(url);
          const ok = check(await ai.readFacts(p, page), page, p);
          if (ok) found.set(ok.url, ok);
        } catch (e) { errors.push(e); }
        await set("checked=checked+1, kept=$2", [found.size]);
      }
    };
    await Promise.all(Array.from({ length: 5 }, worker));
    if (urls.length && errors.length === urls.length) throw errors[0];

    // Matches nobody acted on are replaced; anything drafted or sent stays.
    await q("delete from opportunities where user_id=$1 and status='new'", [userId]);
    const ranked = [...found.values()].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
    let rank = 0;
    for (const o of ranked) {
      const added = await q(
        `insert into opportunities(id,user_id,search_id,rank,demo,url,name,kind,organizer,summary,remote,place,distance_mi,deadline,contact_email,apply_url,quote,reasons,score,parts)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20) on conflict (user_id,url) do nothing returning id`,
        [newId(), userId, id, rank + 1, demo, o.url, o.name, o.kind, o.organizer, o.summary, o.remote, o.place, o.distance_mi, o.deadline,
          o.contact_email, o.apply_url, o.quote, JSON.stringify(o.reasons), o.score, JSON.stringify(o.parts)]);
      if (added.length) rank++;
    }
    await set("status='done', stage='done', kept=$2", [rank]);
  } catch (e) {
    console.error("search failed", id, e);
    await set("status='failed', error=$2", ["The search didn't finish. It hasn't counted towards your daily limit, so please try again."]);
  }
}

/** Free accounts see their top three. */
export const isLocked = (o: { rank: number; status: string }, plan: string) => plan !== "pro" && o.status === "new" && o.rank > FREE_MATCHES;
export const followUpDate = () => addDays(today(), 7);
