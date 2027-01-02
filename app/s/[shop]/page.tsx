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
      <div className="store-heading-row">
        <div className="store-heading-copy">
          <p className="section-eyebrow"><span /> THE SELLER&apos;S RAIL</p>
          <h1>{s.name}</h1>
          <p>A considered collection of one-of-one finds, ready for a second life.</p>
        </div>
        <div className="store-summary">
          <span>THE COLLECTION</span>
          <strong>{items?.length ?? 0}</strong>
          <span>{(items?.length ?? 0) === 1 ? "ONE-OF-ONE PIECE" : "ONE-OF-ONE PIECES"}</span>
        </div>
      </div>
    </section>
    <section className="store-collection" aria-labelledby="collection-title">
      <div className="collection-heading">
        <div>
          <p className="section-eyebrow"><span /> SELECTED FOR YOU</p>
          <h2 id="collection-title">Find your next favourite.</h2>
        </div>
        <p>Every piece is unique. If it speaks to you, take a closer look.</p>
      </div>
      {!items?.length
        ? <div className="shop-empty"><span aria-hidden="true">✳</span><h2>The rail is taking a breather.</h2><p>Check back soon for something special.</p></div>
        : <div className="rail">{items.map(i =>
          <a key={i.id} href={`/i/${i.id}`} className="tag">
            <div className="tag-image"><img src={i.image_url} alt={i.title} /><span className="tag-status">{state(i)}</span></div>
            <span className="tag-title">{i.title}</span>
            <b>₦{i.price.toLocaleString()}</b>
          </a>)}</div>}
    </section>
    <footer className="route-footer"><a href="/">Made for the rare find <span aria-hidden="true">↗</span></a></footer>
  </main>;
}
