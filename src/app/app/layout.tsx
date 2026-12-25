import { logOut } from "../actions";
import { NavLinks } from "@/components/client";
import { Logo } from "@/components/ui";
import { isDemo } from "@/lib/ai";
import { requireUser } from "@/lib/auth";
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  return (
    <>
      <header className="top line"><Logo /><nav className="main-nav"><NavLinks items={[["/app", "Matches"], ["/app/tracker", "Tracker"], ["/app/profile", "Profile"], ["/app/settings", "Settings"]]} /></nav>
        <form action={logOut}><button className="plain">Sign out</button></form></header>
      <main>{isDemo() && <p className="demo">Demo mode. These matches are made up. Add a Claude API key to search for real roles.</p>}{children}</main>
    </>
  );
}
