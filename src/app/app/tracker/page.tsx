import Link from "next/link";
import { Badge, niceDate } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { today } from "@/lib/rank";
export const metadata = { title: "Tracker" };
export default async function Page() {
  const u = await requireUser();
  const rows = await q<any>(`select o.id, o.name, o.kind, o.status, o.sent_at, o.follow_up_at, (select count(*)::int from proofs p where p.opportunity_id=o.id) files
    from opportunities o where o.user_id=$1 and o.status not in ('new','drafted','passed') order by o.follow_up_at nulls last, o.sent_at desc`, [u.id]);
  const due = rows.filter((r) => r.follow_up_at && r.follow_up_at <= today()).length;
  const count = (s: string) => rows.filter((r) => r.status === s).length;
  return (
    <>
      <h1>Tracker</h1>
      {!rows.length ? <section className="empty"><h2>No emails sent yet</h2><p>Roles move here once you&apos;ve written to the organizer.</p><Link className="button primary" href="/app">See my matches</Link></section> : <>
        <p>{rows.length} contacted, {count("accepted")} accepted, {count("judged")} judged.{due > 0 && <strong> {due} {due === 1 ? "follow-up is" : "follow-ups are"} due.</strong>}</p>
        <div className="table"><table><thead><tr><th>Role</th><th>Status</th><th>Sent</th><th>Follow up</th><th>Proof</th></tr></thead><tbody>
          {rows.map((r) => <tr key={r.id}><td><Link href={`/app/o/${r.id}`}>{r.name}</Link><br /><span className="small">{r.kind}</span></td><td><Badge status={r.status} /></td>
            <td data-label="Sent">{r.sent_at ? niceDate(r.sent_at) : ""}</td><td data-label="Follow up" className={r.follow_up_at && r.follow_up_at <= today() ? "due" : ""}>{r.follow_up_at ? niceDate(r.follow_up_at) : ""}</td><td data-label="Proof">{r.files || "None yet"}</td></tr>)}
        </tbody></table></div></>}
    </>
  );
}
