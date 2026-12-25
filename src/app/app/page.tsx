import Link from "next/link";
import { redirect } from "next/navigation";
import { startSearch, upgrade } from "../actions";
import { Form, SearchProgress } from "@/components/client";
import { Badge, niceDate, Notice, Score } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { one, q } from "@/lib/db";
import { expireStale, isLocked } from "@/lib/search";
import type { Opportunity, Profile } from "@/lib/types";

export const maxDuration = 300;
export const metadata = { title: "Matches" };
export default async function Matches() {
  const u = await requireUser();
  const p = await one<Profile>("select * from profiles where user_id=$1", [u.id]);
  if (!p) redirect("/app/profile");
  await expireStale(u.id);
  const s = await one<any>("select * from searches where user_id=$1 order by created_at desc limit 1", [u.id]);
  const running = s?.status === "running";
  const all = await q<Opportunity>("select * from opportunities where user_id=$1 and status in ('new','drafted') order by score desc, rank", [u.id]);
  const open = all.filter((o) => !isLocked(o, u.plan)), locked = all.length - open.length;
  return (
    <>
      <div className="title">
        <div><h1>Your matches</h1><p>{p.field} · {[p.remote && "remote", p.in_person && `within ${p.radius_mi} miles of ${p.city}`].filter(Boolean).join(" or ")} · <Link href="/app/profile">Edit</Link></p></div>
        {!running && <Form action={startSearch}><button className="primary">{s ? "Search again" : "Find my judging roles"}</button></Form>}
      </div>
      {running && <SearchProgress id={s.id} initial={{ status: s.status, stage: s.stage, candidates: s.candidates, checked: s.checked, kept: s.kept }} />}
      {s?.status === "failed" && <p className="form-error">{s.error}</p>}
      {!running && !all.length && <section className="empty">{s?.status === "done"
        ? <><h2>Nothing passed our checks this time</h2><p>Try a wider radius, include remote roles, or describe your field more broadly, then search again.</p></>
        : <><h2>Ready when you are</h2><p>We&apos;ll search the web, open each page and rank what fits you.</p></>}</section>}
      <ol className="matches">
        {open.map((o) => (
          <li key={o.id} className="card match">
            <Score n={o.score} />
            <div>
              <h2><Link href={`/app/o/${o.id}`}>{o.name}</Link></h2>
              <p className="meta">{o.kind} · {o.place}{o.distance_mi !== null && `, ${o.distance_mi} miles away`} · {o.deadline ? `Apply by ${niceDate(o.deadline)}` : "No deadline stated"}</p>
              <p>{o.reasons.join(". ")}.</p>
            </div>
            <div className="end">{o.status === "drafted" && <Badge status="drafted" />}<Link className="button" href={`/app/o/${o.id}`}>{o.status === "drafted" ? "Open draft" : "See role"}</Link></div>
          </li>
        ))}
      </ol>
      {locked > 0 && <section className="locked card"><div><h2>{locked} more {locked === 1 ? "match" : "matches"} found</h2><p>Upgrade to see every match and run up to 10 searches a day.</p></div>
        <Form action={upgrade}><button className="primary">Upgrade</button></Form></section>}
      <Notice />
    </>
  );
}
