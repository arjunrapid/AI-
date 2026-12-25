import Link from "next/link";
import { BRAND } from "@/lib/brand";
import type { Status } from "@/lib/types";

export const Logo = () => <Link href="/" className="logo"><span aria-hidden="true">P</span>{BRAND}</Link>;
export const Score = ({ n, label = "match" }: { n: number; label?: string }) => <div className="score"><strong>{n}</strong><span>{label}</span></div>;
export const STATUS: Record<Status, string> = {
  new: "New", drafted: "Drafted", sending: "Sending", sent: "Sent", replied: "Replied", accepted: "Accepted", judged: "Judged", declined: "Declined",
};
export const Badge = ({ status }: { status: Status }) => <span className={`badge ${status}`}>{STATUS[status]}</span>;
export function niceDate(d: string | Date) {
  const v = typeof d === "string" ? new Date(d + "T00:00:00Z") : d;
  return v.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}
export const RADII = [10, 25, 50, 100, 250, 500];
export const Notice = () => (
  <p className="notice">Judging is one of several O-1A criteria, and you need proof that you took part, not only an invitation. {BRAND} isn&apos;t a law firm and this isn&apos;t legal advice. Check each role with your immigration lawyer.</p>
);
