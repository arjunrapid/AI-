import { currentUser } from "@/lib/auth";
import { one } from "@/lib/db";
import { expireStale } from "@/lib/search";
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await currentUser();
  if (!u) return new Response(null, { status: 401 });
  await expireStale(u.id);
  const s = await one("select status, stage, candidates, checked, kept from searches where id=$1 and user_id=$2", [(await params).id, u.id]);
  return s ? Response.json(s, { headers: { "cache-control": "no-store" } }) : new Response(null, { status: 404 });
}
