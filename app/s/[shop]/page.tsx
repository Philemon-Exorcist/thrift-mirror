import { dbIfConfigured } from "@/lib/db";
import Wardrobe from "./wardrobe";

export const dynamic = "force-dynamic";

function ShopMessage({ missing = false }: { missing?: boolean }) {
  return <main className="route-empty">
    <a className="site-wordmark" href="/">Thrift <span>Mirror</span><i aria-hidden="true">®</i></a>
    <section className="empty-card">
      <h1>{missing ? "Wardrobe not found." : "This wardrobe is unavailable."}</h1>
      <p>{missing ? "Ask the seller to share their wardrobe link again." : "Try opening the wardrobe again in a moment."}</p>
      <a className="button-primary" href="/">Back to Thrift Mirror <span aria-hidden="true">↗</span></a>
    </section>
  </main>;
}

export default async function Shop({ params }: { params: Promise<{ shop: string }> }) {
  const { shop } = await params;
  const client = dbIfConfigured();
  if (!client) return <ShopMessage />;

  const [seller, inventory] = await Promise.all([
    client.from("shops").select("name").eq("id", shop).maybeSingle(),
    client.from("items").select("id,title,price,image_url,sold,held_until").eq("shop_id", shop).order("created_at", { ascending: false }),
  ]);
  if (seller.error?.code === "22P02" || (!seller.error && !seller.data)) return <ShopMessage missing />;
  if (seller.error || inventory.error || !seller.data) return <ShopMessage />;

  return <Wardrobe shopName={seller.data.name} items={inventory.data ?? []} asOf={Date.now()} />;
}
