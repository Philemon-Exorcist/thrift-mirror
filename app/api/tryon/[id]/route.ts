import { admin } from "@/lib/db";
import { clothsy } from "@/lib/clothsy";
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = admin();
  const { data } = await a.from("tryons").select("id").eq("clothsy_id", id).maybeSingle();
  if (!data) return Response.json({ error: "Not found" }, { status: 404 });
  const t = await clothsy(`/tryons/${encodeURIComponent(id)}`);
  if (t.status === "failed") await a.from("tryons").delete().eq("id", data.id);
  return Response.json({ status: t.status, resultUrl: t.resultUrl });
}
