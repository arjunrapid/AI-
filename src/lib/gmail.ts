import { sign, safeEqual } from "./crypto";

const SCOPES = "openid email https://www.googleapis.com/auth/gmail.send";
export const gmailReady = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
export const appUrl = () => (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
const redirectUri = () => appUrl() + "/api/gmail/callback";

/** Ties the Google round trip to the user who started it, for ten minutes. */
export function makeState(userId: string, now = Date.now()) {
  const body = `${userId}.${now + 600_000}`;
  return `${body}.${sign("gmail:" + body)}`;
}
export function checkState(state: string, userId: string, now = Date.now()) {
  const [id, exp, sig] = state.split(".");
  return !!sig && id === userId && Number(exp) > now && safeEqual(sig, sign(`gmail:${id}.${exp}`));
}
export function consentUrl(userId: string) {
  return "https://accounts.google.com/o/oauth2/v2/auth?" + new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!, redirect_uri: redirectUri(), response_type: "code", scope: SCOPES,
    access_type: "offline", prompt: "consent", state: makeState(userId),
  });
}
async function token(params: Record<string, string>) {
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", signal: AbortSignal.timeout(15_000),
    body: new URLSearchParams({ client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!, ...params }),
  });
  const j = await r.json();
  if (!r.ok) throw Object.assign(new Error(`Google sign-in failed: ${j.error}`), { revoked: j.error === "invalid_grant" });
  return j as { access_token: string; refresh_token?: string; scope: string };
}
export async function exchangeCode(code: string) {
  const t = await token({ code, grant_type: "authorization_code", redirect_uri: redirectUri() });
  if (!t.refresh_token || !t.scope.includes("gmail.send")) throw new Error("Permission to send email was not granted");
  const r = await fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { authorization: `Bearer ${t.access_token}` }, signal: AbortSignal.timeout(15_000) });
  if (!r.ok) throw new Error("Could not read the Gmail address");
  return { refresh: t.refresh_token, email: ((await r.json()) as { email: string }).email };
}
export async function revoke(refresh: string) {
  await fetch("https://oauth2.googleapis.com/revoke", { method: "POST", body: new URLSearchParams({ token: refresh }), signal: AbortSignal.timeout(10_000) }).catch(() => {});
}

const word = (s: string) => `=?UTF-8?B?${Buffer.from(s, "utf8").toString("base64")}?=`;
// Long or accented text becomes several encoded words, split on whole characters.
function header(s: string) {
  const clean = s.replace(/[\r\n]+/g, " ").trim();
  if (/^[\x20-\x7e]{0,60}$/.test(clean) && !clean.includes("=?")) return clean;
  const chars = Array.from(clean);
  const words: string[] = [];
  for (let i = 0; i < chars.length; i += 10) words.push(word(chars.slice(i, i + 10).join("")));
  return words.join("\r\n ");
}
export function buildMime(m: { from: string; fromName: string; to: string; subject: string; body: string }) {
  if (/[\s,;<>]/.test(m.to)) throw new Error("Bad recipient address");
  const text = Buffer.from(m.body.replace(/\r?\n/g, "\r\n"), "utf8").toString("base64").replace(/.{76}/g, "$&\r\n");
  return [`From: ${header(m.fromName).startsWith("=?") ? header(m.fromName) : JSON.stringify(header(m.fromName))} <${m.from}>`, `To: <${m.to}>`, `Subject: ${header(m.subject)}`,
    "MIME-Version: 1.0", "Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: base64", "", text].join("\r\n");
}
export async function sendGmail(refresh: string, mime: string) {
  const t = await token({ refresh_token: refresh, grant_type: "refresh_token" });
  const r = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST", signal: AbortSignal.timeout(30_000),
    headers: { authorization: `Bearer ${t.access_token}`, "content-type": "application/json" },
    body: JSON.stringify({ raw: Buffer.from(mime).toString("base64url") }),
  }).catch((e) => { throw Object.assign(new Error("Gmail did not answer"), { cause: e, uncertain: true }); });
  if (!r.ok) throw new Error(`Gmail refused the message (${r.status})`);
}
