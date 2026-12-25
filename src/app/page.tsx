import Link from "next/link";
import { CityInput } from "@/components/client";
import { Icon, Ring } from "@/components/icons";
import { Logo, Notice } from "@/components/ui";
import { currentUser } from "@/lib/auth";

const EXAMPLES = [["hackathon", "Remote", "Hackathon", "Weekend AI hackathon", 94], ["startup", "New York, 4 mi away", "Startup competition", "Founders pitch night", 88], ["journal", "Remote", "Journal review", "Applied research journal", 86]] as const;
export default async function Home() {
  const user = await currentUser();
  return (
    <>
      <header className="top"><Logo /><nav>{user ? <Link className="button" href="/app">Open my matches</Link>
        : <><Link href="/login">Sign in</Link><Link className="button" href="/signup">Create account</Link></>}</nav></header>
      <main className="home">
        <h1>Find judging roles for your O-1</h1>
        <p className="lede">Add your resume or LinkedIn. See open roles near you or online, then apply or email the organizer.</p>
        {user ? <Link className="button primary" href="/app">See my matches</Link> :
          <form action="/signup" className="bar">
            <div><Icon name="search" /><label className="hide" htmlFor="field">Your field</label><input id="field" name="field" required maxLength={120} placeholder="Your field" /></div>
            <div><Icon name="pin" /><label className="hide" htmlFor="city">Your city</label><CityInput id="city" placeholder="Your city" /></div>
            <button className="primary">Get started</button>
          </form>}
        <ul className="grid examples" aria-label="Examples of matches">
          {EXAMPLES.map(([tint, where, kind, name, n]) => <li key={name} className="match"><div className={`tint ${tint}`}><div className="match-top"><div><p className="where">{where}</p><p className="chips"><span className="chip">{kind}</span></p></div><Ring n={n} /></div><h2>{name}</h2></div></li>)}
        </ul>
        <p className="small">Examples only. Yours come from pages we open and check.</p>
        <Notice />
      </main>
      <footer><Link href="/privacy">Privacy</Link></footer>
    </>
  );
}
