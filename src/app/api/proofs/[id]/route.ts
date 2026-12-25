import { currentUser } from "@/lib/auth";
import { one } from "@/lib/db";
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await currentUser();
  if (!u) return new Response(null, { status: 401 });
  const p = await one("select filename, mime, data from proofs where id=$1 and user_id=$2", [(await params).id, u.id]);
  if (!p) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(p.data), { headers: {
    "content-type": p.mime, "cache-control": "private, no-store",
    "content-disposition": `attachment; filename*=UTF-8''${encodeURIComponent(p.filename).replace(/['()*]/g, (c) => "%" + c.charCodeAt(0).toString(16))}`,
  } });
}
