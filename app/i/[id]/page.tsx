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
  const [busy, setBusy] = useState(false);
  const [mine, setMine] = useState(false);
  const [now, setNow] = useState(Date.now());

  const load = useCallback(async () => {
    const { data } = await db().from("items").select("*, shops(whatsapp)").eq("id", id).maybeSingle();
    if (data) setItem(data as Full);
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

  if (!item) return <main><p>Loading item</p></main>;
  const s = state(item);
  const held = mine && s === "On hold" && localStorage.getItem("hold:" + id) === item.held_until;
  const left = Math.max(0, Math.floor((Date.parse(item.held_until ?? "") - now) / 1000)) || 0;
  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  return <main>
    <a href={`/s/${item.shop_id}`}>Back to shop</a>
    <img className="hero" src={result || item.image_url} alt={item.title} />
    <h1>₦{item.price.toLocaleString()}</h1><p>{item.title}</p>
    {note && <p role="status">{note}</p>}
    {s === "Sold" && <p className="stamp">Sold</p>}
    {s === "On hold" && <p className="stamp">{held ? "Yours" : "On hold"} for {clock}</p>}
    {held && <a className="btn" href={`https://wa.me/${item.shops.whatsapp}?text=${encodeURIComponent("I'm holding " + item.title)}`}>Message seller</a>}
    {s !== "Sold" && <form onSubmit={tryOn}>
      <label>Your photo<input name="photo" type="file" accept="image/*" required /></label>
      <label className="check"><input type="checkbox" name="consent" value="yes" required />I&apos;m 18 or older, this is me, and Clothsy AI may process my photo.</label>
      <button disabled={busy}>{busy ? "Fitting it on you" : "Try it on"}</button>
    </form>}
    {s === "Available" && <form onSubmit={hold}>
      <label>Name<input name="name" required /></label>
      <label>WhatsApp number<input name="phone" type="tel" required /></label>
      <button className="hold">Hold for 30 minutes</button>
    </form>}
  </main>;
}
