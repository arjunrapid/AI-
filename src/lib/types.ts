export type AiProfile = {
  role: string; years: number; headline: string; seniority: "early" | "mid" | "senior" | "leader";
  specialties: string[]; adjacentFields: string[]; facts: string[];
};
export type Profile = {
  user_id: string; field: string; role: string; years: number; highlights: string; link: string;
  city: string; lat: number | null; lng: number | null; radius_mi: number; remote: boolean; in_person: boolean; ai: AiProfile;
};
export const KINDS = ["Competition", "Award", "Festival jury", "Journal review", "Conference review", "Grant panel", "Startup pitch", "Hackathon", "Student contest", "Judging role"] as const;

/** What Claude reads off one page. Code checks it before anyone sees it. */
export type PageFacts = {
  isOpenCall: boolean; name: string; kind: (typeof KINDS)[number]; organizer: string; summary: string;
  remote: boolean; city: string; region: string; countryCode: string;
  deadline: string; chargesJudges: boolean; contactEmail: string; applyUrl: string; quote: string;
  fieldFit: number; seniorityFit: number; fieldReason: string; seniorityReason: string;
};
export type Parts = { field: number; seniority: number; distance: number; deadline: number };
export type Status = "new" | "passed" | "drafted" | "sending" | "sent" | "replied" | "accepted" | "judged" | "declined";
export type Opportunity = {
  id: string; search_id: string; rank: number; demo: boolean; url: string; name: string; kind: string; organizer: string;
  summary: string; remote: boolean; place: string; distance_mi: number | null; deadline: string | null;
  contact_email: string | null; apply_url: string | null; quote: string; reasons: string[]; score: number; parts: Parts;
  status: Status; subject: string; body: string; sent_at: Date | null; sent_via: string | null; follow_up_at: string | null;
};
