import type { Ai } from "./ai";
import type { PageReader } from "./page";
import { addDays, today } from "./rank";
import type { PageFacts, Profile } from "./types";

/** Made-up listings so the app can be tried without any keys. example.org is reserved, so nothing here can reach a real person. */
type Sample = Partial<PageFacts> & { slug: string; name: string; kind: PageFacts["kind"]; days?: number; local?: boolean };
const SAMPLES: Sample[] = [
  { slug: "open-build-weekend", name: "Sample: Open Build Weekend", kind: "Hackathon", remote: true, days: 24, fieldFit: 94, seniorityFit: 90 },
  { slug: "city-founders-prize", name: "Sample: City Founders Prize", kind: "Startup competition", local: true, days: 38, fieldFit: 84, seniorityFit: 88 },
  { slug: "review-letters", name: "Sample: Applied Review Letters", kind: "Journal review", remote: true, fieldFit: 88, seniorityFit: 78 },
  { slug: "practitioner-awards", name: "Sample: Practitioner Awards", kind: "Award", remote: true, days: 51, fieldFit: 80, seniorityFit: 84 },
  { slug: "regional-symposium", name: "Sample: Regional Symposium", kind: "Conference review", local: true, days: 16, fieldFit: 82, seniorityFit: 70 },
  { slug: "student-showcase", name: "Sample: Student Showcase", kind: "Student competition", local: true, days: 5, fieldFit: 72, seniorityFit: 95 },
  { slug: "last-year", name: "Sample: Already Closed", kind: "Award", remote: true, days: -40, fieldFit: 90, seniorityFit: 90 },
  { slug: "pay-to-judge", name: "Sample: Pay to Judge", kind: "Award", remote: true, days: 30, chargesJudges: true, fieldFit: 90, seniorityFit: 90 },
];
const urlOf = (s: Sample) => `https://example.org/sample/${s.slug}`;
const quoteOf = (s: Sample) => `${s.name.replace("Sample: ", "")} is looking for experienced judges.`;
const wait = (ms: number) => new Promise((r) => setTimeout(r, process.env.NODE_ENV === "test" ? 0 : ms));

export const demoAi: Ai = {
  async readProfile(given, pdf) {
    await wait(400);
    // Reading a real file needs Claude, so demo mode says plainly that these are stand-ins.
    const p = pdf ? { ...given, role: given.role || "Sample role", years: given.years || 8, highlights: "Sample achievement: led a team project\nSample achievement: won an industry award" } : given;
    return {
      role: p.role || "Sample role", years: p.years || 8,
      headline: `${p.role}, ${p.field}`, seniority: p.years >= 12 ? "leader" : p.years >= 7 ? "senior" : p.years >= 3 ? "mid" : "early",
      specialties: [p.field], adjacentFields: [], facts: p.highlights.split(/\n+/).map((s) => s.replace(/^[-•*]\s*/, "").trim()).filter(Boolean).slice(0, 12),
    };
  },
  async findCandidates() { await wait(1500); return SAMPLES.map(urlOf); },
  async readFacts(p: Profile, page) {
    await wait(700);
    const s = SAMPLES.find((x) => urlOf(x) === page.url)!;
    const parts = p.city.split(", ");
    return {
      isOpenCall: true, name: s.name, kind: s.kind, organizer: "Sample organizer",
      summary: `Judges score entries in ${p.field.toLowerCase()} and give short written feedback.`, remote: !!s.remote,
      city: s.local ? parts[0] : "", region: s.local && parts.length === 3 ? parts[1] : "", countryCode: s.local && parts.at(-1) === "USA" ? "US" : "",
      deadline: s.days === undefined ? "" : addDays(today(), s.days), chargesJudges: !!s.chargesJudges,
      contactEmail: page.emails[0] ?? "", applyUrl: "", quote: quoteOf(s), fieldFit: s.fieldFit!, seniorityFit: s.seniorityFit!,
      fieldReason: `Entries are in ${p.field.toLowerCase()}, your own field`, seniorityReason: `Your ${p.years} years meet what they ask of judges`,
    };
  },
  async draft(p, sender, o) {
    await wait(700);
    const facts = p.ai.facts.slice(0, 3).map((f) => `- ${f}`).join("\n");
    const name = o.name.replace("Sample: ", "");
    return {
      subject: `Volunteering to judge: ${name}`,
      body: `Hello,\n\nI saw that ${name} is looking for judges, and I would be glad to help. I work in ${p.field.toLowerCase()} as ${p.role}, with ${p.years} years of experience.\n\nA little about my background:\n${facts}\n\nI can commit to reviewing entries on your schedule and giving clear written feedback. I am happy to send my CV. What would the next step be?\n\nKind regards,\n${sender}`,
    };
  },
};
export const demoReader: PageReader = async (url) => {
  const s = SAMPLES.find((x) => urlOf(x) === url);
  if (!s) throw new Error("Unknown sample");
  return { url, text: quoteOf(s), emails: [`${s.slug}@example.org`], links: [] };
};
