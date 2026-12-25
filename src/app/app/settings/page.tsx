import { deleteAccount, disconnectGmail, upgrade } from "../../actions";
import { Form } from "@/components/client";
import { requireUser } from "@/lib/auth";
import { billingReady } from "@/lib/billing";
import { gmailReady } from "@/lib/gmail";
export const metadata = { title: "Settings" };
export default async function Page({ searchParams }: { searchParams: Promise<{ gmail?: string; upgraded?: string }> }) {
  const u = await requireUser();
  const s = await searchParams;
  return (
    <div className="rows">
      <h1>Settings</h1>
      <section className="block"><h2>Gmail</h2>
        {s.gmail === "failed" && <p className="form-error" role="alert">Gmail wasn&apos;t connected. Try again, and tick the box that allows sending email.</p>}
        {u.gmail_email ? <><p>Connected as {u.gmail_email}. We can send the emails you approve. We can&apos;t read your inbox.</p><Form action={disconnectGmail}><button>Disconnect Gmail</button></Form></>
          : gmailReady() ? <><p>Send approved emails from your own address. We ask only for permission to send, not to read your inbox.</p><a className="button primary" href="/api/gmail/start">Connect Gmail</a></>
            : <p>Sending from inside the app isn&apos;t switched on yet. You can still open any draft in Gmail or copy it.</p>}
      </section>
      <section className="block"><h2>Plan</h2>
        {s.upgraded && u.plan === "free" && <p role="status">Thanks! Your payment is being confirmed. Refresh this page in a moment.</p>}
        <p>{u.plan === "pro" ? "You're on the paid plan: every match and up to 10 searches a day." : "You're on the free plan: your top 3 matches and 1 search a day."}</p>
        {billingReady() ? <Form action={upgrade}><button className={u.plan === "pro" ? "" : "primary"}>{u.plan === "pro" ? "Manage billing" : "Upgrade"}</button></Form> : <p className="small">Payments aren&apos;t set up yet.</p>}
      </section>
      <section className="block"><h2>Delete account</h2><p>This removes your profile, matches, drafts and proof files, and cancels any subscription. It can&apos;t be undone, so download your proof first.</p>
        <Form action={deleteAccount}><label htmlFor="confirm">Type {u.email} to confirm</label><input id="confirm" name="confirm" autoComplete="off" /><button className="danger">Delete my account</button></Form>
      </section>
    </div>
  );
}
