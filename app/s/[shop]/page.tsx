import { db, state, type Item } from "@/lib/db";
export const dynamic = "force-dynamic";
export default async function Shop({ params }: { params: Promise<{ shop: string }> }) {
  const { shop } = await params;
  const [{ data: s }, { data }] = await Promise.all([
    db().from("shops").select("name").eq("id", shop).maybeSingle(),
    db().from("items").select("*").eq("shop_id", shop).order("created_at", { ascending: false }),
  ]);
  if (!s) return <main className="route-empty">
    <a className="site-wordmark" href="/">Thrift <span>Mirror</span><i aria-hidden="true">®</i></a>
    <section className="empty-card">
      <p className="section-eyebrow"><span /> SHOP NOT FOUND</p>
      <h1>This rail is out of reach.</h1>
      <p>Ask the seller to send you their shop link again.</p>
      <a className="button-primary" href="/">Back to Thrift Mirror <span aria-hidden="true">↗</span></a>
    </section>
  </main>;
  const items = data as Item[] | null;
  return <main className="storefront">
    <header className="public-nav">
      <a className="site-wordmark" href="/">Thrift <span>Mirror</span><i aria-hidden="true">®</i></a>
      <span className="nav-note">A RAIL OF RARE FINDS</span>
    </header>
    <section className="store-heading">
      <p className="section-eyebrow"><span /> THE SELLER&apos;S RAIL</p>
      <div className="store-heading-row">
        <div>
          <h1>{s.name}</h1>
          <p>One-of-one pieces, picked with care. When it&apos;s gone, it&apos;s gone.</p>
        </div>
        <span className="item-count">{items?.length ?? 0} {(items?.length ?? 0) === 1 ? "PIECE" : "PIECES"}</span>
      </div>
    </section>
    {!items?.length
      ? <section className="shop-empty"><span aria-hidden="true">✳</span><h2>The rail is taking a breather.</h2><p>Check back soon for something special.</p></section>
      : <div className="rail">{items.map(i =>
        <a key={i.id} href={`/i/${i.id}`} className="tag">
          <div className="tag-image"><img src={i.image_url} alt={i.title} /><span className="tag-status">{state(i)}</span></div>
          <span className="tag-title">{i.title}</span>
          <b>₦{i.price.toLocaleString()}</b>
        </a>)}</div>}
    <footer className="route-footer"><a href="/">Made for the rare find <span aria-hidden="true">↗</span></a></footer>
  </main>;
}
