import { admin } from "@/lib/db";
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = admin();
  const { data: { user } } = await a.auth.getUser(req.headers.get("authorization")?.slice(7) ?? "");
  const { data: item } = await a.from("items").select("id, shops!inner(owner)").eq("id", id).eq("shops.owner", user?.id ?? "00000000-0000-0000-0000-000000000000").maybeSingle();
  if (!user || !item) return Response.json({ error: "Not allowed" }, { status: 403 });
  const { action, holdId } = await req.json();
  let q = a.from("items").update(action === "paid" ? { sold: true } : { held_by: null, held_until: null }).eq("id", id).eq("sold", false);
  q = holdId ? q.eq("held_by", holdId) : q.is("held_by", null);
  const { data } = await q.select("id");
  if (!data?.length) return Response.json({ error: "The hold changed. Refresh and check the buyer." }, { status: 409 });
  return Response.json({ ok: true });
}
