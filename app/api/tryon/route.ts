import { admin } from "@/lib/db";
import { clothsy } from "@/lib/clothsy";
const fail = (error: string, status = 400) => Response.json({ error }, { status });

export async function POST(req: Request) {
  const f = await req.formData();
  const photo = f.get("photo");
  if (f.get("consent") !== "yes") return fail("Tick the consent box first.");
  if (!(photo instanceof File) || photo.size > 4_000_000) return fail("Choose a photo under 4 MB.");
  const a = admin();
  const { data: item } = await a.from("items").select("*").eq("id", String(f.get("itemId"))).single();
  if (!item || item.sold) return fail("This item is gone.", 404);
  if (process.env.TRYON_MODE !== "live") return Response.json({ status: "success", resultUrl: item.image_url, mock: true });

  const { data: row, error } = await a.from("tryons").insert({}).select("id").single();
  if (error) return fail("Try again.", 500);
  const { count } = await a.from("tryons").select("*", { count: "exact", head: true });
  try {
    if ((count ?? 0) > Number(process.env.MAX_LIVE_TRYONS ?? 12)) throw new Error("cap");
    const body = new FormData();
    body.set("file", photo, "me.jpg");
    const up = await clothsy("/images", { method: "POST", body });
    const t = await clothsy("/tryons", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": row.id },
      body: JSON.stringify({ personImageId: up.id, garmentImageUrl: item.image_url, title: item.title, consent: true }),
    });
    await a.from("tryons").update({ clothsy_id: t.id }).eq("id", row.id);
    return Response.json({ id: t.id, status: "pending" });
  } catch (e) {
    console.error(e);
    await a.from("tryons").delete().eq("id", row.id);
    return fail("Try-on is unavailable right now. You can still hold the item.", 502);
  }
}
