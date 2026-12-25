import dns from "node:dns";
import http from "node:http";
import net from "node:net";
import zlib from "node:zlib";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { fetchHtml, readPage } from "@/lib/page";

// Stands in for the public web: names resolve to a public address, and connections to it are routed to a local server.
let server: http.Server;
let resolved = "93.184.215.14";
beforeAll(async () => {
  server = http.createServer((req, res) => {
    const html = (s: string) => { res.writeHead(200, { "content-type": "text/html", "content-encoding": "gzip" }); res.end(zlib.gzipSync(s)); };
    if (req.url === "/old") { res.writeHead(302, { location: "/judge" }); res.end(); }
    else if (req.url === "/evil") { res.writeHead(302, { location: "http://169.254.169.254/latest" }); res.end(); }
    else if (req.url === "/judge") html(`<p>Judges wanted</p><a href="/contact">Contact us</a>`);
    else if (req.url === "/contact") html(`<a href="mailto:team@event.example">Email</a>`);
    else if (req.url === "/big") html("x".repeat(4_000_000));
    else { res.writeHead(404); res.end(); }
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const port = (server.address() as net.AddressInfo).port;
  vi.spyOn(dns, "lookup").mockImplementation(((_h: string, _o: unknown, cb: any) => cb(null, [{ address: resolved, family: 4 }])) as any);
  const real = http.get;
  vi.spyOn(http, "get").mockImplementation(((url: string, opts: any, cb: any) => real(url, {
    ...opts, createConnection: (_: unknown, done: any) => {
      opts.lookup(new URL(url).hostname, {}, (e: Error | null) => (e ? done(e) : done(null, net.connect(port, "127.0.0.1"))));
    },
  }, cb)) as any);
});
afterAll(() => { vi.restoreAllMocks(); server.close(); });

it("follows redirects, unzips, and finds the address on the contact page", async () => {
  expect(await readPage("http://event.example/old")).toMatchObject({ url: "http://event.example/judge", text: "Judges wanted\nContact us", emails: ["team@event.example"] });
});
it("refuses redirects into private networks, missing pages and huge pages", async () => {
  await expect(fetchHtml("http://event.example/evil")).rejects.toThrow("Address refused");
  await expect(fetchHtml("http://event.example/none")).rejects.toThrow("404");
  await expect(fetchHtml("http://event.example/big")).rejects.toThrow("too large");
});
it("refuses a public name that resolves to a private address", async () => {
  resolved = "10.0.0.5";
  await expect(fetchHtml("http://event.example/judge")).rejects.toThrow("Private address refused");
});
