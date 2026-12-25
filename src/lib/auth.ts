import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { newToken, sha } from "./crypto";
import { one, q } from "./db";

export type User = {
  id: string; email: string; name: string; plan: "free" | "pro";
  stripe_customer_id: string | null; gmail_email: string | null; gmail_refresh_enc: string | null;
};
const COOKIE = "session";
const DAYS = 30;

export async function startSession(userId: string) {
  const token = newToken();
  const expires = new Date(Date.now() + DAYS * 864e5);
  await q("delete from sessions where expires_at < now()");
  await q("insert into sessions(token_hash, user_id, expires_at) values ($1,$2,$3)", [sha(token), userId, expires]);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", path: "/", expires, secure: (process.env.APP_URL ?? "").startsWith("https:"),
  });
}
export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await q("delete from sessions where token_hash=$1", [sha(token)]);
  jar.delete(COOKIE);
}
export const currentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  return (await one<User>(
    `select u.id, u.email, u.name, u.plan, u.stripe_customer_id, u.gmail_email, u.gmail_refresh_enc
     from sessions s join users u on u.id = s.user_id where s.token_hash=$1 and s.expires_at > now()`, [sha(token)])) ?? null;
});
export async function requireUser(): Promise<User> {
  return (await currentUser()) ?? redirect("/login");
}

/** True when this email has had 10 failed sign-ins in 15 minutes. */
export async function tooManyAttempts(key: string) {
  const r = await one<{ n: number }>(
    "select count(*)::int as n from login_attempts where key=$1 and at > now() - interval '15 minutes'", [key]);
  return (r?.n ?? 0) >= 10;
}
export async function recordAttempt(key: string) {
  await q("delete from login_attempts where at < now() - interval '1 day'");
  await q("insert into login_attempts(key) values ($1)", [key]);
}
