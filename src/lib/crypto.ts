import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";

function secret() {
  const s = process.env.APP_SECRET;
  if (s && s.length >= 32) return s;
  if (process.env.NODE_ENV === "production" && process.env.DEMO_MODE !== "1") {
    throw new Error("APP_SECRET must be set to at least 32 random characters.");
  }
  return "local-development-only-secret-not-for-production";
}
const key = () => createHash("sha256").update("enc:" + secret()).digest();

export const newId = () => randomBytes(12).toString("base64url");
export const newToken = () => randomBytes(32).toString("base64url");
export const sha = (s: string) => createHash("sha256").update(s).digest("hex");
export const sign = (s: string) => createHmac("sha256", secret()).update(s).digest("base64url");
export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function encrypt(text: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  const body = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString("base64");
}
export function decrypt(data: string) {
  const b = Buffer.from(data, "base64");
  const d = createDecipheriv("aes-256-gcm", key(), b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8");
}

const derive = (pw: string, salt: string) => new Promise<Buffer>((ok, no) =>
  scrypt(pw.normalize("NFKC"), salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? no(e) : ok(k))));
export async function hashPassword(pw: string) {
  const salt = randomBytes(16).toString("base64url");
  return `${salt}.${(await derive(pw, salt)).toString("base64url")}`;
}
export async function checkPassword(pw: string, stored: string) {
  const [salt, hash] = stored.split(".");
  return safeEqual((await derive(pw, salt)).toString("base64url"), hash);
}
