import http from "node:http";
import https from "node:https";
import dns from "node:dns";
import net from "node:net";
import zlib from "node:zlib";

/** Pages come from web search, so treat every address as hostile: public hosts only, small, and time-limited. */
const blocked = new net.BlockList();
for (const [a, n] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12],
  ["192.0.0.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 4], ["240.0.0.0", 4]] as const) blocked.addSubnet(a, n, "ipv4");
export function isPublicIp(ip: string) {
  if (net.isIPv4(ip)) return !blocked.check(ip, "ipv4");
  // Global unicast only, minus 6to4 and Teredo/special ranges, which can wrap private IPv4 addresses.
  const first = parseInt(ip.split(":")[0] || "0", 16);
  return net.isIPv6(ip) && first >= 0x2003 && first <= 0x3fff;
}
export function isSafeUrl(raw: string) {
  let u: URL;
  try { u = new URL(raw); } catch { return false; }
  if (!["http:", "https:"].includes(u.protocol) || u.username || u.password) return false;
  if (u.port && !["80", "443"].includes(u.port)) return false;
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(host)) return isPublicIp(host);
  return host.includes(".") && !/\.(local|internal|localhost)$/.test(host);
}
const lookup: net.LookupFunction = (host, opts, cb) => {
  dns.lookup(host, { ...opts, all: true }, (err, addrs) => {
    if (err) return cb(err, "", 0);
    const list = addrs as dns.LookupAddress[];
    if (!list.length || !list.every((a) => isPublicIp(a.address))) return cb(new Error("Private address refused"), "", 0);
    if ((opts as dns.LookupOptions).all) return (cb as any)(null, list);
    cb(null, list[0].address, list[0].family);
  });
};

const MAX_BYTES = 3_000_000;
function get(url: string): Promise<{ status: number; type: string; location?: string; body: string }> {
  return new Promise((ok, no) => {
    const req = (url.startsWith("https:") ? https : http).get(url, {
      lookup, headers: { "user-agent": "Mozilla/5.0 (compatible; JudgingFinder/1.0)", accept: "text/html,text/plain", "accept-encoding": "gzip, br" },
    }, (res) => {
      const enc = res.headers["content-encoding"];
      const stream = enc === "gzip" ? res.pipe(zlib.createGunzip()) : enc === "br" ? res.pipe(zlib.createBrotliDecompress()) : res;
      const chunks: Buffer[] = [];
      let size = 0;
      stream.on("data", (c: Buffer) => {
        size += c.length;
        if (size > MAX_BYTES) { req.destroy(); no(new Error("Page too large")); return; }
        chunks.push(c);
      });
      stream.on("end", () => ok({
        status: res.statusCode ?? 0, type: res.headers["content-type"] ?? "", location: res.headers.location, body: Buffer.concat(chunks).toString("utf8"),
      }));
      stream.on("error", no);
      res.on("error", no);
    });
    req.on("error", no);
    const timer = setTimeout(() => req.destroy(new Error("Page timed out")), 15_000);
    req.on("close", () => clearTimeout(timer));
  });
}
export async function fetchHtml(raw: string): Promise<{ url: string; html: string }> {
  let url = raw;
  for (let hop = 0; hop < 5; hop++) {
    if (!isSafeUrl(url)) throw new Error("Address refused");
    const r = await get(url);
    if (r.status >= 300 && r.status < 400 && r.location) { url = new URL(r.location, url).href; continue; }
    if (r.status !== 200) throw new Error(`Page answered ${r.status}`);
    if (!/text\/(html|plain)|xhtml/.test(r.type)) throw new Error("Not a web page");
    return { url, html: r.body };
  }
  throw new Error("Too many redirects");
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”" };
export function decodeEntities(s: string) {
  return s.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] !== "#") return ENTITIES[e.toLowerCase()] ?? m;
    const n = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : "";
  });
}
export function htmlToText(html: string) {
  return decodeEntities(html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|svg|template)\b[\s\S]*?<\/\1\s*>/gi, " ")
    .replace(/<\/?(p|div|li|ul|ol|h[1-6]|br|tr|section|article|header|footer|table)\b[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " "))
    .replace(/[^\S\n]+/g, " ").replace(/ ?\n[ \n]*/g, "\n").trim();
}
const EMAIL = /[a-z0-9][a-z0-9._%+-]*@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9-]+)*\.[a-z]{2,24}/gi;
export function emailsOn(html: string): string[] {
  const links = [...html.matchAll(/href\s*=\s*["']mailto:([^"'?]+)/gi)].map((m) => { try { return decodeURIComponent(m[1]); } catch { return m[1]; } });
  const found = (links.join(" ") + " " + htmlToText(html)).match(EMAIL) ?? [];
  return [...new Set(found.map((e) => e.toLowerCase()))].filter((e) => !/\.(png|jpe?g|gif|svg|webp|css|js)$/.test(e) && !/^(no-?reply|donotreply)@/.test(e));
}
/** Same-site links likely to hold a contact address or the judge form. */
export function usefulLinks(html: string, base: string): string[] {
  const host = new URL(base).hostname.replace(/^www\./, "");
  const out = new Set<string>();
  for (const m of html.matchAll(/<a\b[^>]*href\s*=\s*["']([^"'#]+)[^>]*>([\s\S]*?)<\/a>/gi)) {
    let u: URL;
    try { u = new URL(decodeEntities(m[1]), base); } catch { continue; }
    if (u.hostname.replace(/^www\./, "") !== host || !/^https?:$/.test(u.protocol)) continue;
    if (/contact|judg|jury|review|about|volunteer/i.test(u.pathname + " " + htmlToText(m[2]))) out.add(u.href);
  }
  out.delete(base);
  return [...out].sort((a, b) => Number(/contact/i.test(b)) - Number(/contact/i.test(a))).slice(0, 2);
}
export function linksOn(html: string, base: string): string[] {
  const out = new Set<string>();
  for (const m of html.matchAll(/href\s*=\s*["']([^"']+)/gi)) { try { out.add(new URL(decodeEntities(m[1]), base).href); } catch { /* not a link */ } }
  return [...out];
}

export type Page = { url: string; text: string; emails: string[]; links: string[] };
export type PageReader = (url: string) => Promise<Page>;
/** Opens a page. If it shows no email address, also looks at up to two contact-style pages on the same site. */
export const readPage: PageReader = async (raw) => {
  const { url, html } = await fetchHtml(raw);
  let emails = emailsOn(html);
  if (!emails.length) {
    const more = await Promise.allSettled(usefulLinks(html, url).map((l) => fetchHtml(l)));
    emails = [...new Set(more.flatMap((r) => (r.status === "fulfilled" ? emailsOn(r.value.html) : [])))];
  }
  return { url, text: htmlToText(html), emails: emails.slice(0, 20), links: linksOn(html, url) };
};
