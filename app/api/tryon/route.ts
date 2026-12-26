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
    const api = clothsy();
    const up = await api.images.upload(photo, { filename: "me.jpg" });
    const t = await api.tryons.create({
      person: { imageId: up.id },
      garment: { url: item.image_url },
      title: item.title.slice(0, 120),
      consent: true,
      idempotencyKey: row.id,
    });
    await a.from("tryons").update({ clothsy_id: t.id }).eq("id", row.id);
    return Response.json({ id: t.id, status: "pending" });
  } catch (e) {
    console.error(e);
    await a.from("tryons").delete().eq("id", row.id);
    return fail("Try-on is unavailable right now. You can still hold the item.", 502);
  }
}
