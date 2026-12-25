import { decrypt } from "./crypto";
import { one, q } from "./db";
import { buildMime, sendGmail } from "./gmail";
import { followUpDate, isLocked } from "./search";
import type { Opportunity, Status } from "./types";

export const DAILY_EMAILS = 20;
/** Shown to the user as is. */
export class Problem extends Error {}

export async function getOpportunity(userId: string, plan: string, id: string) {
  const o = await one<Opportunity>("select * from opportunities where id=$1 and user_id=$2", [id, userId]);
  return o && !isLocked(o, plan) ? o : null;
}
export async function saveDraft(userId: string, id: string, subject: string, body: string) {
  const r = await q(`update opportunities set subject=$3, body=$4, status='drafted' where id=$1 and user_id=$2 and status in ('new','drafted') returning id`,
    [id, userId, subject.trim().slice(0, 200), body.trim().slice(0, 8000)]);
  if (!r.length) throw new Problem("This email has already been sent.");
}

type Sender = { id: string; name: string; gmail_email: string | null; gmail_refresh_enc: string | null };
/** Sends one approved draft. The status change happens first, so a double click can only win once. */
export async function sendDraft(u: Sender, id: string, send = sendGmail) {
  if (!u.gmail_email || !u.gmail_refresh_enc) throw new Problem("Connect your Gmail in Settings first.");
  const n = await one<{ n: number }>("select count(*)::int n from opportunities where user_id=$1 and sent_at > now() - interval '24 hours'", [u.id]);
  if (n!.n >= DAILY_EMAILS) throw new Problem(`You've reached today's limit of ${DAILY_EMAILS} emails, which protects your Gmail reputation.`);
  const o = await one<Opportunity>(
    `update opportunities set status='sending' where id=$1 and user_id=$2 and status='drafted' and not demo
     and contact_email is not null and subject <> '' and body <> '' returning *`, [id, u.id]);
  if (!o) throw new Problem("This email can't be sent. It may already be on its way, or it's missing a subject, message or address.");
  try {
    await send(decrypt(u.gmail_refresh_enc), buildMime({ from: u.gmail_email, fromName: u.name, to: o.contact_email!, subject: o.subject, body: o.body }));
  } catch (e) {
    await q("update opportunities set status='drafted' where id=$1 and status='sending'", [id]);
    if ((e as any).revoked) {
      await q("update users set gmail_email=null, gmail_refresh_enc=null where id=$1", [u.id]);
      throw new Problem("Google has ended the connection to your Gmail. Connect it again in Settings.");
    }
    console.error("gmail send failed", id, e);
    throw new Problem((e as any).uncertain ? "Gmail didn't answer in time. Check your Sent folder before trying again." : "Gmail didn't accept the message. Your draft is saved.");
  }
  await markSent(u.id, id, "gmail");
}
export async function markSent(userId: string, id: string, via: "gmail" | "self") {
  const from = via === "gmail" ? ["sending"] : ["new", "drafted"];
  await q("update opportunities set status='sent', sent_at=now(), sent_via=$4, follow_up_at=$5 where id=$1 and user_id=$2 and status = any($3)",
    [id, userId, from, via, followUpDate()]);
}
/** For the rare case where the server stopped in the middle of a send: only the user can see whether it went. */
export async function resolveSending(userId: string, id: string, wasSent: boolean) {
  if (wasSent) await markSent(userId, id, "gmail");
  else await q("update opportunities set status='drafted' where id=$1 and user_id=$2 and status='sending'", [id, userId]);
}
const NEXT: Partial<Record<Status, Status[]>> = {
  new: ["passed"], drafted: ["passed"], passed: ["new"], sent: ["replied", "accepted", "declined"], replied: ["accepted", "declined"], accepted: ["judged", "declined"], declined: ["replied"], judged: ["accepted"],
};
export const nextSteps = (s: Status) => NEXT[s] ?? [];
export async function moveTo(userId: string, id: string, to: Status) {
  const from = (Object.keys(NEXT) as Status[]).filter((s) => NEXT[s]!.includes(to));
  const r = await q("update opportunities set status=$3, follow_up_at=null where id=$1 and user_id=$2 and status = any($4) returning id", [id, userId, to, from]);
  if (!r.length) throw new Problem("That step isn't available from here.");
}

export const PROOF_KINDS = ["Invitation", "Confirmation", "Thank-you letter", "Certificate", "Other"];
export const MAX_FILE = 4_000_000;
/** Trust the file's first bytes, not its name. */
export function sniff(b: Buffer): string | null {
  if (b.subarray(0, 5).toString("latin1") === "%PDF-") return "application/pdf";
  if (b.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") return "image/png";
  if (b.subarray(0, 3).toString("hex") === "ffd8ff") return "image/jpeg";
  return null;
}

/** Counts one AI writing call. True once someone has used 60 in a day. */
export async function overAiLimit(userId: string) {
  const key = "ai:" + userId;
  const n = await one<{ n: number }>("select count(*)::int n from login_attempts where key=$1 and at > now() - interval '1 day'", [key]);
  if (n!.n >= 60) return true;
  await q("insert into login_attempts(key) values ($1)", [key]);
  return false;
}
