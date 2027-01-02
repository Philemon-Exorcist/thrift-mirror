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

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const token = req.headers.get("authorization")?.slice(7) ?? "";
  const a = admin();
  const { data: { user }, error: authError } = await a.auth.getUser(token);
  if (authError || !user) return Response.json({ error: "Sign in to remove this dress." }, { status: 401 });

  const { data: item, error: itemError } = await a
    .from("items")
    .select("id, shop_id, image_url, shops!inner(owner)")
    .eq("id", id)
    .eq("shops.owner", user.id)
    .maybeSingle();
  if (itemError) return Response.json({ error: "Unable to verify dress ownership." }, { status: 500 });
  if (!item) return Response.json({ error: "Dress not found." }, { status: 404 });

  const { data: deleted, error: deleteError } = await a
    .from("items")
    .delete()
    .eq("id", item.id)
    .eq("shop_id", item.shop_id)
    .select("id");
  if (deleteError) return Response.json({ error: "Unable to remove this dress." }, { status: 500 });
  if (!deleted?.length) return Response.json({ error: "This dress has already changed. Refresh your collection." }, { status: 409 });

  let photoCleanupFailed = false;
  try {
    const imageUrl = new URL(item.image_url);
    const supabaseUrl = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!);
    const prefix = "/storage/v1/object/public/items/";
    if (imageUrl.origin === supabaseUrl.origin && imageUrl.pathname.startsWith(prefix)) {
      const path = decodeURIComponent(imageUrl.pathname.slice(prefix.length));
      if (path.startsWith(`${user.id}/`) && !path.includes("..")) {
        const { error } = await a.storage.from("items").remove([path]);
        photoCleanupFailed = Boolean(error);
      } else {
        photoCleanupFailed = true;
      }
    } else {
      photoCleanupFailed = true;
    }
  } catch {
    photoCleanupFailed = true;
  }

  return Response.json({
    ok: true,
    ...(photoCleanupFailed ? { warning: "Dress removed, but its photo could not be cleaned up." } : {}),
  });
}
