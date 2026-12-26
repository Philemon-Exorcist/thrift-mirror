import { db, state, type Item } from "@/lib/db";
export const dynamic = "force-dynamic";
export default async function Shop({ params }: { params: Promise<{ shop: string }> }) {
  const { shop } = await params;
  const [{ data: s }, { data }] = await Promise.all([
    db().from("shops").select("name").eq("id", shop).maybeSingle(),
    db().from("items").select("*").eq("shop_id", shop).order("created_at", { ascending: false }),
  ]);
  if (!s) return <main><h1>Shop not found</h1><p>Ask the seller for the link again.</p></main>;
  return <main><h1>{s.name}</h1>
    {!data?.length && <p>Nothing on the rail yet.</p>}
    <div className="rail">{(data as Item[] | null)?.map(i =>
      <a key={i.id} href={`/i/${i.id}`} className="tag"><img src={i.image_url} alt={i.title} />
        <b>₦{i.price.toLocaleString()}</b><span>{i.title}</span><em>{state(i)}</em></a>)}</div>
  </main>;
}
