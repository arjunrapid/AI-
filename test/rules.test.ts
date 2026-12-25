import { describe, expect, it } from "vitest";
import { findCity, resolveCity, suggestCities } from "@/lib/cities";
import { checkPassword, decrypt, encrypt, hashPassword } from "@/lib/crypto";
import { buildMime, checkState, makeState } from "@/lib/gmail";
import { emailsOn, htmlToText, isPublicIp, isSafeUrl, usefulLinks } from "@/lib/page";
import { cleanDate, milesBetween, score } from "@/lib/rank";
import { pagesIn } from "@/lib/ai";
import { sniff } from "@/lib/outreach";

describe("cities", () => {
  it("finds what people type", () => {
    expect(suggestCities("new york")[0].label).toBe("New York City, NY, USA");
    expect(suggestCities("nyc")[0].label).toBe("New York City, NY, USA");
    expect(resolveCity("Portland, ME, USA")!.label).toBe("Portland, ME, USA");
    expect(suggestCities("sao pau")[0].label).toMatch(/^São Paulo/);
    expect(resolveCity("zzzzqq")).toBeNull();
  });
  it("uses the region and country from a page", () => {
    expect(findCity("Portland", "ME", "US")!.label).toBe("Portland, ME, USA");
    expect(findCity("Portland", "", "US")!.label).toBe("Portland, OR, USA");
    expect(findCity("London", "", "GB")!.label).toBe("London, United Kingdom");
    expect(findCity("Zzyzxville", "", "US")).toBeNull();
    expect(findCity("Portland", "TX", "US")!.label).toBe("Portland, TX, USA");
    expect(findCity("Chicago", "WY", "US")).toBeNull();
  });
});

describe("ranking", () => {
  it("measures distance", () => {
    expect(milesBetween(resolveCity("New York City, NY, USA")!, resolveCity("Philadelphia, PA, USA")!)).toBeGreaterThan(75);
    expect(milesBetween(resolveCity("New York City, NY, USA")!, resolveCity("Philadelphia, PA, USA")!)).toBeLessThan(90);
  });
  it("puts field fit ahead of being nearby", () => {
    const base = { seniorityFit: 80, radiusMi: 50, deadline: null };
    const right = score({ ...base, fieldFit: 95, remote: false, distanceMi: 50 });
    const near = score({ ...base, fieldFit: 60, remote: false, distanceMi: 0 });
    expect(right.total).toBeGreaterThan(near.total);
  });
  it("accepts only real dates", () => {
    expect(cleanDate("2027-02-28")).toBe("2027-02-28");
    for (const bad of ["", "Rolling", "2027-02-31", "2027-13-01", "Feb 3"]) expect(cleanDate(bad)).toBeNull();
  });
});

describe("web pages", () => {
  it("refuses private and odd addresses", () => {
    for (const bad of ["http://127.0.0.1/", "http://169.254.169.254/latest", "http://[::1]/", "http://[::ffff:10.0.0.1]/", "http://localhost/", "http://2130706433/",
      "http://db.internal/", "file:///etc/passwd", "https://a:b@example.com/", "http://example.com:5432/", "http://[2002:7f00:1::]/", "http://[2001:0:1::]/"]) expect(isSafeUrl(bad), bad).toBe(false);
    expect(isSafeUrl("https://example.com/judges")).toBe(true);
    expect(isPublicIp("8.8.8.8")).toBe(true);
    expect(isPublicIp("2606:4700::1111")).toBe(true);
  });
  it("reads text and emails, not scripts", () => {
    const html = `<style>a{}</style><script>var x="fake@evil.com"</script><p>Judges&nbsp;wanted &amp; welcome</p><a href="mailto:Judges%40Example.com?subject=x">Write</a><img src="logo@2x.png">`;
    expect(htmlToText(html)).toContain("Judges wanted & welcome");
    expect(emailsOn(html)).toEqual(["judges@example.com"]);
  });
  it("follows only same-site contact links", () => {
    const html = `<a href="/contact">Contact</a><a href="https://other.com/contact">Contact</a><a href="/pricing">Pricing</a>`;
    expect(usefulLinks(html, "https://www.example.com/x")).toEqual(["https://www.example.com/contact"]);
  });
  it("reads the candidate list", () => {
    expect(pagesIn("Notes https://no.com\n<pages>\nhttps://a.com/x\n- https://b.com\nhttps://a.com/x\n</pages>")).toEqual(["https://a.com/x", "https://b.com"]);
    expect(pagesIn("nothing")).toEqual([]);
  });
});

describe("secrets and email format", () => {
  it("protects passwords and tokens", async () => {
    const h = await hashPassword("correct horse");
    expect(await checkPassword("correct horse", h)).toBe(true);
    expect(await checkPassword("wrong", h)).toBe(false);
    expect(decrypt(encrypt("tökén"))).toBe("tökén");
  });
  it("ties the Google sign-in to one user for ten minutes", () => {
    const s = makeState("u1", 1000);
    expect(checkState(s, "u1", 2000)).toBe(true);
    expect(checkState(s, "u2", 2000)).toBe(false);
    expect(checkState(s, "u1", 1000 + 600_001)).toBe(false);
    expect(checkState(s.replace("u1", "u2"), "u2", 2000)).toBe(false);
  });
  it("can't be tricked into extra headers", () => {
    const m = buildMime({ from: "me@gmail.com", fromName: 'José "J"\r\nBcc: x@y.com', to: "a@b.com", subject: "Hi\r\nBcc: spam@x.com", body: "Hello\nthere" });
    const [head, body] = m.split("\r\n\r\n");
    expect(head).not.toMatch(/^Bcc:/m);
    expect(Buffer.from(body, "base64").toString()).toBe("Hello\r\nthere");
    expect(() => buildMime({ from: "a@b.c", fromName: "x", to: "a@b.com, c@d.com", subject: "", body: "" })).toThrow();
  });
  it("keeps long accented subjects intact", () => {
    const subject = "Bénévole pour juger: 日本語 🎉 ".repeat(5).trim();
    const head = buildMime({ from: "a@b.co", fromName: "x", to: "a@b.co", subject, body: "" }).match(/Subject: ([\s\S]*?)\r\nMIME/)![1];
    expect([...head.matchAll(/=\?UTF-8\?B\?(.*?)\?=/g)].map((m) => Buffer.from(m[1], "base64").toString()).join("")).toBe(subject);
    for (const l of head.split("\r\n")) expect(l.length).toBeLessThanOrEqual(76);
  });
  it("identifies files by content", () => {
    expect(sniff(Buffer.from("%PDF-1.7"))).toBe("application/pdf");
    expect(sniff(Buffer.from("<html>"))).toBeNull();
  });
});
