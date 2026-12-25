import Link from "next/link";
import { CityInput } from "@/components/client";
import { Icon, Ring } from "@/components/icons";
import { Logo, Notice } from "@/components/ui";
import { currentUser } from "@/lib/auth";

export default async function Home() {
  const user = await currentUser();
  return (
    <div className="site">
      <header className="top"><Logo /><nav>{user ? <Link className="button" href="/app">Open my matches</Link>
        : <><Link href="/login">Sign in</Link><Link className="button" href="/signup">Create account</Link></>}</nav></header>
      <main className="home">
        <section className="hero">
          <h1>Get invited to judge.</h1>
          <p className="lede">Whatever your field, find the awards, competitions, journals and panels that need judges like you. Apply or email them, and keep the proof for your O-1.</p>
          {user ? <Link className="button primary" href="/app">See my matches</Link> :
            <form action="/signup" className="bar">
              <div><Icon name="search" /><label className="hide" htmlFor="field">Your field</label><input id="field" name="field" required maxLength={120} placeholder="Your field" /></div>
              <div><Icon name="pin" /><label className="hide" htmlFor="city">Your city</label><CityInput id="city" placeholder="Your city" /></div>
              <button className="primary">Find roles</button>
            </form>}
          <p className="small">Start with your resume or LinkedIn. Your first 3 matches are free.</p>
        </section>
        <section className="stage" aria-label="Example of a match and its email">
          <div className="match"><div className="tint student"><div className="match-top"><p className="chips"><span className="chip">Student contest</span></p><Ring n={94} /></div>
            <h2>Young Scientists Prize</h2><p className="where"><Icon name="pin" />Brooklyn, 4 mi away</p><p className="why">Entries are in biology, your own field</p></div>
            <div className="match-foot"><p><b>Example organizer</b><span>Jan 18 · 24 days left</span></p></div></div>
          <div className="letter"><div className="mail-row"><span>To</span><p>judges@example.org</p></div><div className="mail-row"><span>Subject</span><p>Volunteering to judge</p></div>
            <p>Hello,</p><p>I lead a biology lab in New York and would be glad to judge this year. I have reviewed research for eight years and can give clear written feedback.</p><p>What would the next step be?</p></div>
          <p className="small">An example, not a real event</p>
        </section>
        {!user && <section className="fields"><h2>For any field</h2><ul>{["Science", "Medicine", "Business", "Technology", "Education", "Sport", "Design", "Film", "Music", "Food"].map((f) => <li key={f}><Link href={`/signup?field=${f}`}>{f}</Link></li>)}</ul></section>}
        <section className="points">
          <div><h2>Checked at the source</h2><p>We open every page and show you the line that asks for judges. Closed calls and pay-to-judge offers are left out.</p></div>
          <div><h2>Sent by you</h2><p>We draft the email from your background. You edit it, and nothing goes out until you send it.</p></div>
          <div><h2>Ready for your lawyer</h2><p>Track each reply, and keep invitations and thank-you letters beside the role.</p></div>
        </section>
        <Notice />
      </main>
      <footer><Link href="/privacy">Privacy</Link></footer>
    </div>
  );
}
