"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useParams } from "next/navigation";
import { db, shrink, state, type Item } from "@/lib/db";
type Full = Item & { shops: { whatsapp: string } };

export default function ItemPage() {
  const { id } = useParams<{ id: string }>();
  const [item, setItem] = useState<Full>();
  const [result, setResult] = useState("");
  const [note, setNote] = useState("");
  const [loadState, setLoadState] = useState<"loading" | "ready" | "missing" | "error">("loading");
  const [busy, setBusy] = useState(false);
  const [mine, setMine] = useState(false);
  const [now, setNow] = useState(Date.now());

  const load = useCallback(async () => {
    const { data, error } = await db().from("items").select("*, shops(whatsapp)").eq("id", id).maybeSingle();
    if (error) {
      setLoadState("error");
    } else if (data) {
      setItem(data as Full);
      setLoadState("ready");
    } else {
      setLoadState("missing");
    }
  }, [id]);
  useEffect(() => {
    load(); setMine(localStorage.getItem("hold:" + id) !== null);
    const a = setInterval(load, 4000), b = setInterval(() => setNow(Date.now()), 1000);
    return () => { clearInterval(a); clearInterval(b); };
  }, [id, load]);

  async function tryOn(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setNote(""); setResult("");
    try {
      const f = new FormData(e.currentTarget);
      f.set("photo", await shrink(f.get("photo") as File), "me.jpg");
      f.set("itemId", id);
      let r = await (await fetch("/api/tryon", { method: "POST", body: f })).json();
      const job = r.id;
      for (let n = 0; job && r.status !== "success" && r.status !== "failed" && n < 36; n++) {
        await new Promise(ok => setTimeout(ok, 2500));
        r = await (await fetch("/api/tryon/" + job)).json();
      }
      if (r.status !== "success") throw new Error(r.error ?? "That didn't work. Try a clearer photo.");
      setResult(r.resultUrl); setNote(r.mock ? "Demo mode: showing the item photo." : "AI-generated try-on.");
    } catch (err) { setNote((err as Error).message); }
    setBusy(false);
  }
  async function hold(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setNote("");
    const f = new FormData(e.currentTarget);
    const res = await fetch("/api/hold", { method: "POST", body: JSON.stringify({ itemId: id, name: f.get("name"), phone: f.get("phone") }) });
    const r = await res.json();
    if (res.ok) { localStorage.setItem("hold:" + id, r.until); setMine(true); } else setNote(r.error);
    load();
  }

  if (!item) return <main className="route-empty">
    <a className="site-wordmark" href="/">Thrift <span>Mirror</span><i aria-hidden="true">®</i></a>
    <section className="empty-card">
      {loadState === "loading" && <><p className="section-eyebrow"><span /> HOLD ON</p><h1>Finding your piece.</h1><p>Just a moment while we bring it up.</p></>}
      {loadState === "missing" && <><p className="section-eyebrow"><span /> NO LONGER ON THE RAIL</p><h1>This piece has moved on.</h1><p>It may have found a new home, or the link may have changed.</p></>}
      {loadState === "error" && <><p className="section-eyebrow"><span /> A LITTLE PAUSE</p><h1>We couldn&apos;t load this piece.</h1><p>Check your connection and give it another try.</p><button className="button-primary" onClick={load}>Try again <span aria-hidden="true">↻</span></button></>}
      {loadState !== "error" && <a className="button-primary" href="/">Back to Thrift Mirror <span aria-hidden="true">↗</span></a>}
    </section>
  </main>;
  const s = state(item);
  const held = mine && s === "On hold" && localStorage.getItem("hold:" + id) === item.held_until;
  const left = Math.max(0, Math.floor((Date.parse(item.held_until ?? "") - now) / 1000)) || 0;
  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  return <main className="item-page">
    <header className="public-nav item-nav">
      <a className="item-back" href={`/s/${item.shop_id}`}><span aria-hidden="true">←</span> Back to wardrobe</a>
      <a className="site-wordmark" href="/">Thrift <span>Mirror</span><i aria-hidden="true">®</i></a>
    </header>
    <div className="product-layout">
      <section className="product-visual" aria-label="Item photo">
        <div className="product-photo-frame">
          <img src={result || item.image_url} alt={item.title} />
          <span className="photo-caption">{result ? "YOUR TRY-ON" : "ONE-OF-ONE"}</span>
        </div>
        <p className="product-photo-note">A rare find, waiting for its next chapter.</p>
      </section>

      <section className="product-details">
        <p className="section-eyebrow"><span /> THE SELLER&apos;S RAIL</p>
        <h1>{item.title}</h1>
        <p className="product-price">₦{item.price.toLocaleString()}</p>
        <p className={`product-status status-${s.toLowerCase().replace(" ", "-")}`}>
          <span />{s === "On hold" ? `${held ? "Held for you" : "On hold"} · ${clock}` : s}
        </p>
        {note && <p className="interaction-message" role="status">{note}</p>}

        {held && <div className="held-callout">
          <p>It&apos;s yours for now. Message the seller to arrange payment.</p>
          <a className="button-primary" href={`https://wa.me/${item.shops.whatsapp}?text=${encodeURIComponent("I'm holding " + item.title)}`}>Message seller <span aria-hidden="true">↗</span></a>
        </div>}

        {s !== "Sold" && <form className="interaction-card" onSubmit={tryOn}>
          <div className="interaction-heading"><span className="interaction-index">01</span><div><h2>See it on you</h2><p>Try the piece on before you decide.</p></div></div>
          <label>Your photo<input name="photo" type="file" accept="image/*" required /></label>
          <label className="check"><input type="checkbox" name="consent" value="yes" required />I&apos;m 18 or older, this is me, and Clothsy AI may process my photo.</label>
          <button className="button-primary" disabled={busy}>{busy ? "Fitting it on you..." : "Try it on"} {!busy && <span aria-hidden="true">↗</span>}</button>
        </form>}

        {s === "Available" && <form className="interaction-card hold-card" onSubmit={hold}>
          <div className="interaction-heading"><span className="interaction-index">02</span><div><h2>Keep it close</h2><p>Hold it for 30 minutes while you arrange payment.</p></div></div>
          <label>Your name<input name="name" autoComplete="name" required /></label>
          <label>WhatsApp number<input name="phone" type="tel" autoComplete="tel" required /></label>
          <button className="button-hold">Hold for 30 minutes <span aria-hidden="true">↗</span></button>
        </form>}
        {s === "Sold" && <div className="sold-callout"><span aria-hidden="true">✳</span><p>This find has found its person. There&apos;s always another one out there.</p></div>}
      </section>
    </div>
    <footer className="route-footer"><a href="/">Made for the rare find <span aria-hidden="true">↗</span></a></footer>
  </main>;
}
