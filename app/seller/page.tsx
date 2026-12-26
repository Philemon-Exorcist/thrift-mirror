"use client";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { db, shrink, state, type Item } from "@/lib/db";
type Hold = { id: string; name: string; phone: string };

export default function Seller() {
  const sb = useMemo(db, []);
  const [uid, setUid] = useState("");
  const [shop, setShop] = useState<{ id: string; name: string }>();
  const [items, setItems] = useState<Item[]>([]);
  const [holds, setHolds] = useState<Hold[]>([]);
  const [note, setNote] = useState("");

  async function load(u = uid) {
    const { data: s } = await sb.from("shops").select("*").eq("owner", u).maybeSingle();
    if (!s) return;
    setShop(s);
    const { data } = await sb.from("items").select("*").eq("shop_id", s.id).order("created_at", { ascending: false });
    setItems(data ?? []);
    const ids = (data ?? []).map(i => i.held_by).filter(Boolean);
    setHolds((await sb.from("holds").select("*").in("id", ids)).data ?? []);
  }
  useEffect(() => {
    const { data } = sb.auth.onAuthStateChange((_, s) => { if (s) { setUid(s.user.id); setTimeout(() => load(s.user.id)); } });
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => { if (uid) { const t = setInterval(() => load(), 5000); return () => clearInterval(t); } }, [uid]);

  async function submit(e: FormEvent<HTMLFormElement>, run: (f: FormData) => Promise<{ error: { message: string } | null }>, ok = "Saved") {
    e.preventDefault();
    const form = e.currentTarget;
    setNote("Working");
    const { error } = await run(new FormData(form));
    setNote(error ? error.message : ok);
    if (!error) { form.reset(); load(); }
  }
  async function act(i: Item, action: "paid" | "release") {
    const { data } = await sb.auth.getSession();
    const r = await fetch("/api/items/" + i.id, { method: "POST", headers: { Authorization: "Bearer " + data.session?.access_token }, body: JSON.stringify({ action, holdId: i.held_by }) });
    setNote(r.ok ? "Updated" : (await r.json()).error);
    load();
  }

  return <main>
    <h1>{shop?.name ?? "Seller"}</h1>
    {note && <p role="status">{note}</p>}
    {!uid ? <form onSubmit={e => submit(e, f => sb.auth.signInWithOtp({ email: String(f.get("email")), options: { emailRedirectTo: location.origin + "/seller" } }), "Check your email for the sign-in link.")}>
      <label>Email<input name="email" type="email" required /></label><button>Email me a link</button>
    </form> : !shop ? <form onSubmit={e => submit(e, async f => await sb.from("shops").insert({ name: f.get("name"), whatsapp: String(f.get("wa")).replace(/\D/g, "").replace(/^0/, "234") }))}>
      <label>Shop name<input name="name" required /></label><label>WhatsApp number<input name="wa" type="tel" required /></label><button>Open shop</button>
    </form> : <>
      <button onClick={() => { navigator.clipboard.writeText(`${location.origin}/s/${shop.id}`); setNote("Link copied"); }}>Copy shop link</button>
      <form onSubmit={e => submit(e, async f => {
        const path = `${uid}/${crypto.randomUUID()}.jpg`;
        const up = await sb.storage.from("items").upload(path, await shrink(f.get("photo") as File), { contentType: "image/jpeg" });
        if (up.error) return up;
        return await sb.from("items").insert({ shop_id: shop.id, title: f.get("title"), price: Number(f.get("price")), image_url: sb.storage.from("items").getPublicUrl(path).data.publicUrl });
      }, "Item added")}>
        <label>Photo<input name="photo" type="file" accept="image/*" required /></label>
        <label>Title<input name="title" required /></label>
        <label>Price in naira<input name="price" type="number" min="1" required /></label>
        <button>Add item</button>
      </form>
      {items.map(i => { const h = holds.find(x => x.id === i.held_by); return <div className="row" key={i.id}>
        <img src={i.image_url} alt="" />
        <div><b>{i.title}</b><p>{state(i)}{h && !i.sold ? `: ${h.name}, ${h.phone}${state(i) === "Available" ? " (expired)" : ""}` : ""}</p>
          {!i.sold && <button onClick={() => act(i, "paid")}>Paid</button>} {!i.sold && i.held_by && <button onClick={() => act(i, "release")}>Release</button>}
        </div></div>; })}
    </>}
  </main>;
}
