import { redirect } from "next/navigation";
import { search, upgrade } from "../actions";
import { Board } from "@/components/board";
import { CityInput, Form, SearchProgress } from "@/components/client";
import { Icon } from "@/components/icons";
import { niceDate, Notice, RADII } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { one, q } from "@/lib/db";
import { isSafeUrl } from "@/lib/page";
import { daysUntil } from "@/lib/rank";
import { expireStale, isLocked } from "@/lib/search";
import type { Opportunity, Profile } from "@/lib/types";

export const maxDuration = 300;
export const metadata = { title: "Matches" };
export default async function Matches() {
  const u = await requireUser();
  const p = await one<Profile>("select * from profiles where user_id=$1", [u.id]);
  if (!p) redirect("/app/start");
  await expireStale(u.id);
  const s = await one<any>("select * from searches where user_id=$1 order by created_at desc limit 1", [u.id]);
  const running = s?.status === "running";
  const all = await q<Opportunity>("select * from opportunities where user_id=$1 and status in ('new','drafted','passed') order by score desc, rank", [u.id]);
  // Only what a card shows leaves the server, and nothing at all for locked matches.
  const cards = all.filter((o) => !isLocked(o, u.plan)).map((o) => ({
    id: o.id, name: o.name, kind: o.kind, organizer: o.organizer, place: o.place, remote: o.remote, miles: o.distance_mi, status: o.status,
    deadline: o.deadline && niceDate(o.deadline).replace(/, \d+$/, ""), days: o.deadline ? daysUntil(o.deadline) : null, reason: o.reasons[0] ?? o.summary, score: o.score, email: !!o.contact_email, applyUrl: o.apply_url, url: !o.demo && isSafeUrl(o.url) ? o.url : null,
  }));
  return (
    <>
      <h1>Matches</h1>
      <Form action={search} className="search" key={`${p.field}|${p.city}|${p.radius_mi}|${p.remote}|${p.in_person}`}>
        <div className="bar">
          <div><Icon name="search" /><label className="hide" htmlFor="field">Field</label><input id="field" name="field" required maxLength={120} defaultValue={p.field} /></div>
          <div><Icon name="pin" /><label className="hide" htmlFor="city">City</label><CityInput id="city" defaultValue={p.city} placeholder="Your city" /></div>
          <button className="primary" disabled={running}>{running ? "Searching" : "Search"}</button>
        </div>
        <input type="hidden" name="where" value="1" />
        <div className="options"><label className="hide" htmlFor="radius">Distance</label><select id="radius" name="radius" defaultValue={p.radius_mi}>{RADII.map((r) => <option key={r} value={r}>Within {r} miles</option>)}</select>
          <label className="toggle"><input type="checkbox" name="in_person" defaultChecked={p.in_person} /><span>In person</span></label>
          <label className="toggle"><input type="checkbox" name="remote" defaultChecked={p.remote} /><span>Remote</span></label></div>
      </Form>
      {running && <SearchProgress key={s.id} id={s.id} initial={{ status: s.status, stage: s.stage, candidates: s.candidates, checked: s.checked, kept: s.kept }} />}
      {running && !all.length && <div className="grid" aria-hidden="true">{[0, 1, 2].map((i) => <div key={i} className="match ghost"><div className="tint other" /><div className="match-foot" /></div>)}</div>}
      {s?.status === "failed" && <p className="form-error">{s.error}</p>}
      {all.length > 0 ? <Board cards={cards} locked={all.length - cards.length}><Form action={upgrade}><button className="primary">Upgrade</button></Form></Board>
        : !running && <section className="empty"><h2>{s?.status === "done" ? "Nothing passed our checks this time" : "Ready when you are"}</h2>
          <p>{s?.status === "done" ? "Try a wider distance, turn on remote, or use a broader field." : "Press Search to find roles that fit you."}</p></section>}
      <Notice />
    </>
  );
}
