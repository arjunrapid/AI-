import { logOut } from "../actions";
import { NavLinks } from "@/components/client";
import { Logo } from "@/components/ui";
import { isDemo } from "@/lib/ai";
import { requireUser } from "@/lib/auth";
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const u = await requireUser();
  return (
    <div className="shell">
      <aside>
        <Logo />
        <nav aria-label="Main"><NavLinks items={[["/app", "Matches", "grid"], ["/app/tracker", "Tracker", "list"], ["/app/profile", "Profile", "user"], ["/app/settings", "Settings", "gear"]]} /></nav>
        <div className="who"><b>{u.name}</b><span>{u.email}</span><form action={logOut}><button className="plain">Sign out</button></form></div>
      </aside>
      <main>{isDemo() && <p className="demo">Demo mode. These matches are made up. Add a Claude API key to search for real roles.</p>}{children}</main>
    </div>
  );
}
