"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { getAi } from "@/lib/ai";
import { endSession, recordAttempt, requireUser, startSession, tooManyAttempts } from "@/lib/auth";
import { billingReady, stripe } from "@/lib/billing";
import { resolveCity } from "@/lib/cities";
import { checkPassword, decrypt, hashPassword, newId } from "@/lib/crypto";
import { one, q } from "@/lib/db";
import { appUrl, revoke } from "@/lib/gmail";
import * as out from "@/lib/outreach";
import { beginSearch, runSearch } from "@/lib/search";
import type { Profile, Status } from "@/lib/types";

export type Result = { error?: string; ok?: string } | null;
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const say = (e: unknown): Result => {
  if (e instanceof out.Problem) return { error: e.message };
  console.error(e);
  return { error: "Something went wrong on our side. Please try again." };
};

export async function signUp(_: Result, f: FormData): Promise<Result> {
  const email = str(f, "email").toLowerCase(), name = str(f, "name").slice(0, 100), password = String(f.get("password") ?? "");
  if (!name) return { error: "Enter your name. Organizers will see it on your emails." };
  if (!z.email().safeParse(email).success) return { error: "Enter a valid email address." };
  if (password.length < 10 || password.length > 200) return { error: "Use a password of at least 10 characters." };
  const id = newId();
  const made = await q("insert into users(id,email,name,password_hash) values ($1,$2,$3,$4) on conflict do nothing returning id", [id, email, name, await hashPassword(password)]);
  if (!made.length) return { error: "That email already has an account. Sign in instead." };
  await startSession(id);
  const start = new URLSearchParams();
  for (const k of ["field", "city"]) if (str(f, k)) start.set(k, str(f, k).slice(0, 120));
  redirect("/app/start" + (start.size ? "?" + start : ""));
}
const DUMMY = hashPassword("not a real password");
export async function logIn(_: Result, f: FormData): Promise<Result> {
  const email = str(f, "email").toLowerCase().slice(0, 254);
  if (await tooManyAttempts(email)) return { error: "Too many tries. Wait 15 minutes, then try again." };
  const u = await one("select id, password_hash from users where email=$1", [email]);
  // Check a dummy hash for unknown emails, so timing doesn't reveal who has an account.
  const good = await checkPassword(String(f.get("password") ?? "").slice(0, 200), u?.password_hash ?? (await DUMMY));
  if (!u || !good) { await recordAttempt(email); return { error: "That email and password don't match." }; }
  await startSession(u.id);
  redirect("/app");
}
export async function logOut() { await endSession(); redirect("/"); }

const RADIUS = [10, 25, 50, 100, 250, 500];
/** Saves whichever profile fields the form contains and keeps the rest. Returns a message when something needs fixing. */
async function storeProfile(userId: string, f: FormData): Promise<string | null> {
  const prev = await one<Profile>("select * from profiles where user_id=$1", [userId]);
  const text = (k: "field" | "role" | "highlights" | "link", max: number) => (f.has(k) ? str(f, k).slice(0, max) : prev?.[k] ?? "");
  const field = text("field", 120), link = text("link", 300);
  let role = text("role", 160), highlights = text("highlights", 12000);
  let years = f.has("years") ? Math.round(Number(f.get("years") || NaN)) : prev?.years ?? 0;
  const where = f.has("where");
  const remote = where ? f.get("remote") === "on" : prev?.remote ?? true;
  const inPerson = where ? f.get("in_person") === "on" : prev?.in_person ?? true;
  const radius = f.has("radius") ? Number(f.get("radius")) : prev?.radius_mi ?? 50;
  if (!field) return "Enter your field.";
  if (prev && !role) return "Enter your current role.";
  if (!(years >= 0 && years <= 70)) return "Enter your years of experience as a number.";
  if (!remote && !inPerson) return "Choose remote, in person, or both.";
  if (link && !/^https?:\/\/\S+$/.test(link)) return "Your link should start with https://";
  if (!RADIUS.includes(radius)) return "Choose a distance.";
  const city = f.has("city") ? str(f, "city") : prev?.city ?? "";
  const place = resolveCity(city);
  if (!place && (inPerson || city)) return city ? "We don't recognise that city. Pick one from the list." : "Enter your city, or choose remote only.";

  const file = f.get("cv");
  let pdf: Buffer | undefined;
  if (file instanceof File && file.size) {
    if (file.size > out.MAX_FILE) return "That file is over 4 MB. Try a smaller PDF.";
    pdf = Buffer.from(await file.arrayBuffer());
    if (out.sniff(pdf) !== "application/pdf") return "That file isn't a PDF. Save it as a PDF and try again.";
    // A new file replaces what an older one said.
    if (!f.has("role")) role = "";
    if (!f.has("years")) years = 0;
    if (!f.has("highlights")) highlights = "";
  }
  if (!pdf && highlights.length < 20) return "Add your resume or LinkedIn PDF, so your emails have something real to say.";
  const same = prev && !pdf && prev.field === field && prev.role === role && prev.years === years && prev.highlights === highlights && prev.link === link;
  if (!same && (await out.overAiLimit(userId))) return "That's a lot of changes for one day. Please try again tomorrow.";
  const ai = same ? prev.ai : await (await getAi()).readProfile({ field, role, years, highlights, link }, pdf);
  // The file isn't kept, so what was read from it becomes the editable text.
  if (pdf) highlights = ai.facts.join("\n");
  await q(`insert into profiles(user_id,field,role,years,highlights,link,city,lat,lng,radius_mi,remote,in_person,ai)
    values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) on conflict (user_id) do update set field=$2,role=$3,years=$4,highlights=$5,link=$6,
    city=$7,lat=$8,lng=$9,radius_mi=$10,remote=$11,in_person=$12,ai=$13,updated_at=now()`,
    [userId, field, role || ai.role.slice(0, 160), years || Math.max(0, Math.min(70, ai.years)), highlights, link,
      place?.label ?? "", place?.lat ?? null, place?.lng ?? null, radius, remote, inPerson, JSON.stringify(ai)]);
  return null;
}
async function launch(u: { id: string; plan: "free" | "pro" }): Promise<Result> {
  let id: string;
  try { id = await beginSearch(u.id, u.plan); } catch (e) { return { error: (e as Error).message }; }
  after(() => runSearch(id, u.id));
  revalidatePath("/app", "layout");
  return null;
}
/** First visit: read the resume or LinkedIn PDF, then start searching straight away. */
export async function onboard(_: Result, f: FormData): Promise<Result> {
  const u = await requireUser();
  try {
    const problem = await storeProfile(u.id, f);
    if (problem) return { error: problem };
  } catch (e) { return say(e); }
  await launch(u);
  redirect("/app");
}
export async function saveProfile(_: Result, f: FormData): Promise<Result> {
  const u = await requireUser();
  try {
    const problem = await storeProfile(u.id, f);
    if (problem) return { error: problem };
  } catch (e) { return say(e); }
  revalidatePath("/app", "layout");
  return { ok: "Saved." };
}
export async function search(_: Result, f: FormData): Promise<Result> {
  const u = await requireUser();
  try {
    const problem = await storeProfile(u.id, f);
    if (problem) return { error: problem };
  } catch (e) { return say(e); }
  return launch(u);
}

async function mine(id: string) {
  const u = await requireUser();
  const o = await out.getOpportunity(u.id, u.plan, id);
  if (!o) throw new out.Problem("That match isn't available.");
  return { u, o };
}
export async function writeDraft(_: Result, f: FormData): Promise<Result> {
  try {
    const { u, o } = await mine(str(f, "id"));
    const p = await one<Profile>("select * from profiles where user_id=$1", [u.id]);
    if (await out.overAiLimit(u.id)) return { error: "You've used today's AI drafts. You can still edit by hand." };
    const d = await (await getAi()).draft(p!, u.name, o);
    await out.saveDraft(u.id, o.id, d.subject, d.body);
    revalidatePath("/app", "layout");
    return null;
  } catch (e) { return say(e); }
}
export async function draftAction(_: Result, f: FormData): Promise<Result> {
  try {
    const { u, o } = await mine(str(f, "id"));
    const subject = str(f, "subject"), body = str(f, "body"), act = str(f, "act");
    if (!subject || !body) return { error: "Add a subject and a message." };
    await out.saveDraft(u.id, o.id, subject, body);
    if (act === "send") await out.sendDraft(u, o.id);
    if (act === "self") await out.markSent(u.id, o.id, "self");
    revalidatePath("/app", "layout");
    return { ok: act === "save" ? "Draft saved." : "" };
  } catch (e) { return say(e); }
}
export async function setStatus(_: Result, f: FormData): Promise<Result> {
  try {
    const { u, o } = await mine(str(f, "id"));
    const to = str(f, "to");
    if (o.status === "sending") await out.resolveSending(u.id, o.id, to === "sent");
    else await out.moveTo(u.id, o.id, to as Status);
    revalidatePath("/app", "layout");
    return null;
  } catch (e) { return say(e); }
}
export async function addProof(_: Result, f: FormData): Promise<Result> {
  try {
    const { u, o } = await mine(str(f, "id"));
    const file = f.get("file"), kind = str(f, "kind");
    if (!(file instanceof File) || !file.size) return { error: "Choose a file." };
    if (file.size > out.MAX_FILE) return { error: "That file is over 4 MB." };
    if (!out.PROOF_KINDS.includes(kind)) return { error: "Choose what this file is." };
    const data = Buffer.from(await file.arrayBuffer()), mime = out.sniff(data);
    if (!mime) return { error: "Upload a PDF, PNG or JPG." };
    const n = await one<{ n: number }>("select count(*)::int n from proofs where user_id=$1", [u.id]);
    if (n!.n >= 100) return { error: "You've reached 100 files. Remove some first." };
    await q("insert into proofs(id,user_id,opportunity_id,kind,filename,mime,size,data) values ($1,$2,$3,$4,$5,$6,$7,$8)",
      [newId(), u.id, o.id, kind, file.name.slice(0, 200), mime, data.length, data]);
    revalidatePath("/app", "layout");
    return { ok: "File saved." };
  } catch (e) { return say(e); }
}
export async function removeProof(_: Result, f: FormData): Promise<Result> {
  const u = await requireUser();
  await q("delete from proofs where id=$1 and user_id=$2", [str(f, "proof"), u.id]);
  revalidatePath("/app", "layout");
  return null;
}

export async function upgrade(_: Result): Promise<Result> {
  const u = await requireUser();
  if (!billingReady()) return { error: "Payments aren't set up yet." };
  let url: string | null;
  try {
    let customer = u.stripe_customer_id;
    if (!customer) {
      customer = (await stripe().customers.create({ email: u.email, metadata: { user: u.id } }, { idempotencyKey: `customer-${u.id}` })).id;
      await q("update users set stripe_customer_id=$2 where id=$1", [u.id, customer]);
    }
    url = u.plan === "pro"
      ? (await stripe().billingPortal.sessions.create({ customer, return_url: appUrl() + "/app/settings" })).url
      : (await stripe().checkout.sessions.create({
        mode: "subscription", customer, line_items: [{ price: process.env.STRIPE_PRICE_ID!, quantity: 1 }],
        success_url: appUrl() + "/app/settings?upgraded=1", cancel_url: appUrl() + "/app/settings",
      })).url;
  } catch (e) { return say(e); }
  redirect(url!);
}
export async function disconnectGmail(_: Result): Promise<Result> {
  const u = await requireUser();
  if (u.gmail_refresh_enc) await revoke(decrypt(u.gmail_refresh_enc));
  await q("update users set gmail_email=null, gmail_refresh_enc=null where id=$1", [u.id]);
  revalidatePath("/app/settings");
  return { ok: "Gmail disconnected." };
}
export async function deleteAccount(_: Result, f: FormData): Promise<Result> {
  const u = await requireUser();
  if (str(f, "confirm").toLowerCase() !== u.email) return { error: "Type your account email to confirm." };
  try {
    // Deleting the Stripe customer also cancels the subscription. If that fails, keep the account so billing can be fixed.
    if (u.stripe_customer_id && billingReady()) await stripe().customers.del(u.stripe_customer_id);
    if (u.gmail_refresh_enc) await revoke(decrypt(u.gmail_refresh_enc));
    await q("delete from users where id=$1", [u.id]);
  } catch (e) { return say(e); }
  await endSession();
  redirect("/");
}
