import Link from "next/link";
import { notFound } from "next/navigation";
import { addProof, draftAction, removeProof, setStatus, writeDraft } from "../../../actions";
import { Editor, Form } from "@/components/client";
import { Ring } from "@/components/icons";
import { Badge, niceDate, STATUS } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { getOpportunity, nextSteps, PROOF_KINDS } from "@/lib/outreach";
import { isSafeUrl } from "@/lib/page";
export const maxDuration = 120;
export const metadata = { title: "Role" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser();
  const o = await getOpportunity(u.id, u.plan, (await params).id);
  if (!o) notFound();
  const proofs = await q<any>("select id, kind, filename, size from proofs where opportunity_id=$1 and user_id=$2 order by created_at", [o.id, u.id]);
  const before = ["new", "drafted", "passed"].includes(o.status);
  const Hidden = <input type="hidden" name="id" value={o.id} />;
  return (
    <>
      <p><Link href={before ? "/app" : "/app/tracker"}>{before ? "Back to matches" : "Back to tracker"}</Link></p>
      <div className="role-head"><Ring n={o.score} /><div><h1>{o.name}</h1><p className="meta">{o.kind} · {o.organizer} <Badge status={o.status} /></p></div></div>
      <div className="split">
        <section className={`card tint ${o.kind.toLowerCase().split(" ")[0]}`}>
          <h2>The role</h2>
          <p>{o.summary}</p>
          <blockquote>{o.quote}</blockquote>
          <dl>
            <dt>Where</dt><dd>{o.place}{o.distance_mi !== null && `, ${o.distance_mi} miles away`}</dd>
            <dt>Deadline</dt><dd>{o.deadline ? niceDate(o.deadline) : "Not stated"}</dd>
            <dt>Contact</dt><dd>{o.contact_email ?? "No address published"}</dd>
            <dt>Source</dt><dd>{o.demo ? "Sample data, no real page" : isSafeUrl(o.url) && <a href={o.url} target="_blank" rel="noreferrer">Open the page</a>}</dd>
            {o.apply_url && <><dt>Sign-up form</dt><dd><a href={o.apply_url} target="_blank" rel="noreferrer">Open the form</a></dd></>}
          </dl>
          <h3>Why it fits you</h3><ul>{o.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
        </section>
        <section className="card">
          {o.status === "passed" && <><h2>You passed on this</h2><Form action={setStatus}>{Hidden}<button name="to" value="new">Restore</button></Form></>}
          {o.status === "new" && <>{o.apply_url && <><h2>Apply</h2><p>They have a sign-up form for judges.</p><p><a className="button primary" href={o.apply_url} target="_blank" rel="noreferrer">Open their form</a></p></>}<h2>{o.apply_url ? "Or email them" : "Email them"}</h2><p>We&apos;ll draft an email from your profile. You can change anything before it goes.</p>
            {!o.contact_email && <p>This organizer doesn&apos;t publish an email address, so use the draft in their form or on their contact page.</p>}
            <Form action={writeDraft}>{Hidden}<button className="primary">Draft my email</button></Form></>}
          {o.status === "drafted" && <><h2>Your email</h2>
            <p className="to">To: {o.contact_email ?? "no address published, so paste this into their form"}</p>
            <Form action={draftAction}>{Hidden}<Editor to={o.contact_email} gmail={u.gmail_email} demo={o.demo} subject={o.subject} body={o.body} /></Form>
            {o.demo && <p className="small">This is a sample role, so it can&apos;t be sent.</p>}
            {!u.gmail_email && !o.demo && <p className="small"><Link href="/app/settings">Connect Gmail</Link> to send from here.</p>}
            <Form action={writeDraft} confirm="Replace this draft with a new one? Your edits will be lost.">{Hidden}<button className="plain">Write a new draft</button></Form></>}
          {o.status === "sending" && <><h2>Sending</h2><p>If this doesn&apos;t change in a minute, look in your Gmail Sent folder and tell us what happened.</p>
            <Form action={setStatus}>{Hidden}<div className="actions"><button name="to" value="sent">It was sent</button><button name="to" value="drafted">It wasn&apos;t sent</button></div></Form></>}
          {!before && o.status !== "sending" && <><h2>{STATUS[o.status]}</h2>
            <p>{o.sent_at && `Sent ${niceDate(o.sent_at)}${o.sent_via === "self" ? " by you" : " from your Gmail"}. `}{o.follow_up_at && `Follow up on ${niceDate(o.follow_up_at)} if you haven't heard back.`}</p>
            {nextSteps(o.status).length > 0 && <Form action={setStatus}>{Hidden}<div className="actions">{nextSteps(o.status).map((s) => <button key={s} name="to" value={s}>Mark as {STATUS[s].toLowerCase()}</button>)}</div></Form>}
            <details><summary>Read the email</summary><p><strong>{o.subject}</strong></p><p className="pre">{o.body}</p></details>
            <h3>Proof</h3><p>Save the invitation, then something showing you did the judging, such as a thank-you letter.</p>
            <ul className="files">{proofs.map((f) => <li key={f.id}><span><a href={`/api/proofs/${f.id}`}>{f.filename}</a> <span className="small">{f.kind}</span></span>
              <Form action={removeProof} confirm={`Delete ${f.filename}?`}><input type="hidden" name="proof" value={f.id} /><button className="plain">Delete</button></Form></li>)}</ul>
            <Form action={addProof}>{Hidden}<label htmlFor="kind">Type</label><select id="kind" name="kind">{PROOF_KINDS.map((k) => <option key={k}>{k}</option>)}</select>
              <label htmlFor="file">File (PDF, PNG or JPG, up to 4 MB)</label><input id="file" name="file" type="file" accept=".pdf,.png,.jpg,.jpeg" required /><button>Add file</button></Form></>}
        </section>
      </div>
    </>
  );
}
