import type { Metadata, Viewport } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/instrument-sans";
import "./globals.css";
import { BRAND } from "@/lib/brand";

export const metadata: Metadata = {
  title: { default: `${BRAND}: judging roles for your O-1`, template: `%s · ${BRAND}` },
  description: "Find judging and peer review roles in your field, checked against the source page, with an email ready to send.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0b4f48" };
export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
