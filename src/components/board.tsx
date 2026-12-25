"use client";
import Link from "next/link";
import { useState } from "react";
import { setStatus } from "@/app/actions";
import { Form } from "./client";
import { Icon, Ring } from "./icons";

export type CardData = {
  id: string; name: string; kind: string; organizer: string; place: string; remote: boolean; miles: number | null; reason: string;
  deadline: string | null; days: number | null; score: number; email: boolean; applyUrl: string | null; url: string | null; status: string;
};
export const tintOf = (kind: string) => kind.toLowerCase().split(" ")[0];
const left = (d: number) => (d <= 0 ? "Closes today" : d === 1 ? "1 day left" : `${d} days left`);

export function MatchCard({ o }: { o: CardData }) {
  const passed = o.status === "passed";
  return (
    <li className="match">
      <div className={`tint ${tintOf(o.kind)}`}>
        <div className="match-top"><p className="chips"><span className="chip">{o.kind}</span>{o.status === "drafted" && <span className="chip dark">Draft ready</span>}</p><Ring n={o.score} /></div>
        <h2><Link href={`/app/o/${o.id}`}>{o.name}</Link></h2>
        <p className="where"><Icon name="pin" />{o.place}{o.miles !== null && (o.miles < 1 ? ", in your city" : `, ${o.miles} mi away`)}</p>
        <p className="why">{o.reason}</p>
        <div className="strip">
          <Form action={setStatus}><input type="hidden" name="id" value={o.id} /><button name="to" value={passed ? "new" : "passed"} aria-label={`${passed ? "Restore" : "Pass on"} ${o.name}`}><Icon name={passed ? "back" : "pass"} />{passed ? "Restore" : "Pass"}</button></Form>
          {o.url && <a href={o.url} target="_blank" rel="noreferrer"><Icon name="link" />Event page</a>}
          <Link href={`/app/o/${o.id}`} aria-label={`Details for ${o.name}`}><Icon name="doc" />Details</Link>
        </div>
      </div>
      <div className="match-foot">
        <p><b>{o.organizer}</b><span className={o.days !== null && o.days <= 7 ? "soon" : ""}>{o.deadline ? `${o.deadline} · ${left(o.days!)}` : "No deadline stated"}</span></p>
        {!passed && <div className="buttons">
          {(o.email || !o.applyUrl) && <Link className={`button ${o.applyUrl ? "" : "primary"}`} href={`/app/o/${o.id}`} aria-label={`Email ${o.name}`}>Email</Link>}
          {o.applyUrl && <a className="button primary" href={o.applyUrl} target="_blank" rel="noreferrer">Apply</a>}
        </div>}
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
      <ul className="grid">{shown.map((o) => <MatchCard key={o.id} o={o} />)}</ul>
      {!shown.length && !(locked && view === "all") && <p className="none">Nothing here yet.</p>}
      {locked > 0 && view === "all" && <section className="more"><Icon name="lock" /><div><h2>{locked} more {locked === 1 ? "match" : "matches"} for you</h2><p>Upgrade to see every match and search up to 10 times a day.</p></div>{children}</section>}
    </>
  );
}
