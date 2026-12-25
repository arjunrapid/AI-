import { currentUser } from "@/lib/auth";
import { appUrl, consentUrl, gmailReady } from "@/lib/gmail";
export async function GET() {
  const u = await currentUser();
  if (!u) return Response.redirect(appUrl() + "/login");
  return Response.redirect(gmailReady() ? consentUrl(u.id) : appUrl() + "/app/settings");
}
