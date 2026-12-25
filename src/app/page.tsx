import Link from "next/link";
import { CityInput } from "@/components/client";
import { Logo, Notice, RADII, Score } from "@/components/ui";
import { currentUser } from "@/lib/auth";

export default async function Home() {
  const user = await currentUser();
  return (
    <>
      <header className="top"><Logo /><nav>{user ? <Link className="button" href="/app">Open my matches</Link>
        : <><Link href="/login">Sign in</Link><Link className="button" href="/signup">Create account</Link></>}</nav></header>
      <main>
        <section className="hero">
          <div>
            <h1>Find somewhere to judge.</h1>
            <p className="lede">Judging other people&apos;s work can support an O-1 case. Tell us your field and where you can go. We find open calls, check each one, and write the email.</p>
            <div className="paddles" aria-hidden="true"><Score n={94} label="field" /><Score n={88} label="experience" /><Score n={100} label="distance" /></div>
          </div>
          <form action={user ? "/app/profile" : "/signup"} className="card start">
            <label htmlFor="field">Your field</label>
            <input id="field" name="field" required maxLength={120} placeholder="Machine learning" />
            <div className="pair">
              <div><label htmlFor="city">Your city</label><CityInput id="city" /></div>
              <div><label htmlFor="radius">Within</label><select id="radius" name="radius" defaultValue="50">{RADII.map((r) => <option key={r} value={r}>{r} miles</option>)}</select></div>
            </div>
            <label className="check"><input type="checkbox" name="remote" value="on" defaultChecked /> Include remote roles</label>
            <button className="primary wide">Find my judging roles</button>
            <p className="small">Your first 3 matches are free.</p>
          </form>
        </section>
        <section className="facts">
          <div><h2>Every role has a source</h2><p>We open the page, quote the line that asks for judges, and link to it. If we can&apos;t confirm it, you don&apos;t see it.</p></div>
          <div><h2>Real contacts only</h2><p>We show an email address only if it&apos;s published on the organizer&apos;s site. We never guess one.</p></div>
          <div><h2>Nothing sends without you</h2><p>You edit and approve each email. It goes from your own Gmail, so replies come to you.</p></div>
          <div><h2>Proof in one place</h2><p>Keep invitations, confirmations and thank-you letters beside each role, ready for your lawyer.</p></div>
        </section>
        <Notice />
      </main>
      <footer><Link href="/privacy">Privacy</Link></footer>
    </>
  );
}
