import Link from "next/link";
import { logOut } from "../actions";
import { Logo } from "@/components/ui";
import { isDemo } from "@/lib/ai";
import { requireUser } from "@/lib/auth";
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  return (
    <>
      <header className="top"><Logo /><nav>
        <Link href="/app">Matches</Link><Link href="/app/tracker">Tracker</Link><Link href="/app/profile">Profile</Link><Link href="/app/settings">Settings</Link>
        <form action={logOut}><button className="plain">Sign out</button></form>
      </nav></header>
      {isDemo() && <p className="demo">Demo mode: every match is made-up sample data. Add a Claude API key to search for real roles.</p>}
      <main className="app">{children}</main>
    </>
  );
}
