"use client";
import Link from "next/link";
import { useState } from "react";
import { setStatus } from "@/app/actions";
import { Form } from "./client";
import { Icon, Ring } from "./icons";

export type CardData = {
  id: string; name: string; kind: string; organizer: string; place: string; remote: boolean; miles: number | null;
  deadline: string | null; score: number; email: boolean; applyUrl: string | null; url: string | null; status: string;
};
const slug = (kind: string) => kind.toLowerCase().split(" ")[0];

export function MatchCard({ o }: { o: CardData }) {
  return (
    <li className="match">
      <div className={`tint ${slug(o.kind)}`}>
        <div className="match-top">
          <div>
            <p className="where">{o.place}{o.miles !== null && <span> {o.miles < 1 ? "in your city" : `${o.miles} mi away`}</span>}</p>
            <p className="chips"><span className="chip">{o.kind}</span>{o.status === "drafted" && <span className="chip">Draft ready</span>}<span className="when">{o.deadline ? `Apply by ${o.deadline}` : "No deadline stated"}</span></p>
          </div>
          <Ring n={o.score} />
        </div>
        <h2><Link href={`/app/o/${o.id}`}>{o.name}</Link></h2>
        <div className="strip">
          {o.url ? <a href={o.url} target="_blank" rel="noreferrer"><Icon name="link" />Event page</a> : <span title="Sample data has no real page"><Icon name="link" />Sample event</span>}
          <Link href={`/app/o/${o.id}`} aria-label={`Details for ${o.name}`}><Icon name="doc" />Details</Link>
        </div>
      </div>
      <div className="match-foot">
        <p><b>{o.organizer}</b><span>{o.email ? "Email published" : o.applyUrl ? "Sign-up form" : "Contact through their site"}</span></p>
        <div className="buttons">
          <Form action={setStatus}><input type="hidden" name="id" value={o.id} />
            <button name="to" value={o.status === "passed" ? "new" : "passed"} aria-label={`${o.status === "passed" ? "Restore" : "Pass on"} ${o.name}`}>{o.status === "passed" ? "Restore" : "Pass"}</button></Form>
          {o.status !== "passed" && <>
            {o.applyUrl && <a className="button primary" href={o.applyUrl} target="_blank" rel="noreferrer">Apply</a>}
            {(o.email || !o.applyUrl) && <Link className={`button ${o.applyUrl ? "" : "primary"}`} href={`/app/o/${o.id}`} aria-label={`Email ${o.name}`}>Email</Link>}
          </>}
        </div>
      </div>
    </li>
  );
}

export function Board({ cards, locked, children }: { cards: CardData[]; locked: number; children?: React.ReactNode }) {
  const [view, setView] = useState("all");
  const live = cards.filter((c) => c.status !== "passed");
  const views: [string, string, CardData[]][] = [
    ["all", "All", live], ["near", "Near you", live.filter((c) => !c.remote)], ["remote", "Remote", live.filter((c) => c.remote)],
    ["email", "Can email", live.filter((c) => c.email)], ["passed", "Passed", cards.filter((c) => c.status === "passed")],
  ];
  const shown = views.find((v) => v[0] === view)![2];
  return (
    <>
      <div className="pills" role="group" aria-label="Show">
        {views.map(([k, label, list]) => (k !== "passed" || list.length > 0 || view === k) && <button key={k} aria-pressed={view === k} onClick={() => setView(k)}>{label} <span>{list.length}</span></button>)}
      </div>
      <ul className="grid">
        {shown.map((o) => <MatchCard key={o.id} o={o} />)}
        {locked > 0 && view === "all" && <li className="match more"><Icon name="lock" /><h2>{locked} more {locked === 1 ? "match" : "matches"}</h2><p>Upgrade to see them all.</p>{children}</li>}
      </ul>
      {!shown.length && !(locked && view === "all") && <p className="none">Nothing here yet.</p>}
    </>
  );
}
