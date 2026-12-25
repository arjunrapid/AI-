import { currentUser } from "@/lib/auth";
import { encrypt } from "@/lib/crypto";
import { q } from "@/lib/db";
import { appUrl, checkState, exchangeCode } from "@/lib/gmail";
export async function GET(req: Request) {
  const back = (r: string) => Response.redirect(`${appUrl()}/app/settings?gmail=${r}`);
  const u = await currentUser();
  if (!u) return Response.redirect(appUrl() + "/login");
  const p = new URL(req.url).searchParams;
  if (!p.get("code") || !checkState(p.get("state") ?? "", u.id)) return back("failed");
  try {
    const g = await exchangeCode(p.get("code")!);
    await q("update users set gmail_email=$2, gmail_refresh_enc=$3 where id=$1", [u.id, g.email, encrypt(g.refresh)]);
    return back("connected");
  } catch (e) { console.error("gmail connect failed", e); return back("failed"); }
}
