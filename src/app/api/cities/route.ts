import { suggestCities } from "@/lib/cities";
export function GET(req: Request) {
  const text = new URL(req.url).searchParams.get("q")?.slice(0, 80) ?? "";
  return Response.json(suggestCities(text).map((p) => p.label), { headers: { "cache-control": "public, max-age=86400" } });
}
