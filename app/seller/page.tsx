"use client";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { db, shrink, state, type Item } from "@/lib/db";
type Hold = { id: string; name: string; phone: string };
type AuthMode = "sign-in" | "sign-up";

function authErrorMessage(error: unknown, mode: AuthMode) {
  const message = error instanceof Error ? error.message.toLowerCase() : "";
  const name = error instanceof Error ? error.name : "";
  const code = error && typeof error === "object" && "code" in error && typeof error.code === "string"
    ? error.code.toLowerCase()
    : "";

  if (name === "AuthRetryableFetchError" || /network|failed to fetch|fetch failed|load failed/i.test(message)) {
    return "Network error. Check your connection and try again.";
  }
  if (code === "weak_password" || name === "AuthWeakPasswordError" || message.includes("weak password")) {
    return "Password is too weak. Use at least 8 characters and choose a stronger password.";
  }
  if (mode === "sign-up" && (code === "user_already_exists" || /already registered|already exists/i.test(message))) {
    return "An account with this email already exists. Sign in instead.";
  }
  if (code === "email_not_confirmed" || message.includes("email not confirmed")) {
    return "Confirm your email before signing in.";
  }
  if (mode === "sign-in" && (code === "invalid_credentials" || message.includes("invalid login credentials"))) {
    return "Incorrect email or password.";
  }
  return mode === "sign-in" ? "Unable to sign in. Please try again." : "Unable to create your account. Please try again.";
}

export default function Seller() {
  const sb = useMemo(db, []);
  const [uid, setUid] = useState("");
  const [shop, setShop] = useState<{ id: string; name: string }>();
  const [items, setItems] = useState<Item[]>([]);
  const [holds, setHolds] = useState<Hold[]>([]);
  const [note, setNote] = useState("");
  const [authMode, setAuthMode] = useState<AuthMode>("sign-in");
  const [authBusy, setAuthBusy] = useState(false);
  const [removingId, setRemovingId] = useState("");

  function clearSellerState() {
    setUid("");
    setShop(undefined);
    setItems([]);
    setHolds([]);
  }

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
    const { data } = sb.auth.onAuthStateChange((_, s) => {
      if (s) {
        setUid(s.user.id);
        setTimeout(() => load(s.user.id));
      } else {
        clearSellerState();
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => { if (uid) { const t = setInterval(() => load(), 5000); return () => clearInterval(t); } }, [uid]);

  async function authenticate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fields = new FormData(form);
    const email = String(fields.get("email")).trim();
    const password = String(fields.get("password"));

    if (password.length < 8) {
      setNote("Password must be at least 8 characters.");
      return;
    }
    if (authMode === "sign-up" && password !== String(fields.get("confirmPassword"))) {
      setNote("Passwords do not match.");
      return;
    }

    setAuthBusy(true);
    setNote("");
    try {
      if (authMode === "sign-in") {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) setNote(authErrorMessage(error, authMode));
      } else {
        const { data, error } = await sb.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${location.origin}/seller` },
        });
        if (error) {
          setNote(authErrorMessage(error, authMode));
        } else if (!data.session) {
          setNote("Check your email to confirm your account.");
        } else {
          setNote("Account created.");
          form.reset();
        }
      }
    } catch (error) {
      setNote(authErrorMessage(error, authMode));
    } finally {
      setAuthBusy(false);
    }
  }

  async function signOut() {
    setAuthBusy(true);
    setNote("");
    try {
      const { error } = await sb.auth.signOut();
      if (error) {
        setNote("Unable to sign out. Please try again.");
      } else {
        clearSellerState();
      }
    } catch {
      setNote("Network error. Check your connection and try again.");
    } finally {
      setAuthBusy(false);
    }
  }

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
  async function remove(i: Item) {
    const warning = i.held_by ? " This will also cancel its active hold." : "";
    if (!window.confirm(`Remove "${i.title}" from your shop?${warning}`)) return;

    setRemovingId(i.id);
    setNote("");
    try {
      const { data, error } = await sb.auth.getSession();
      if (error || !data.session) {
        setNote("Your session expired. Sign in again to remove this dress.");
        return;
      }
      const response = await fetch(`/api/items/${i.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${data.session.access_token}` },
      });
      const result = await response.json();
      if (!response.ok) {
        setNote(result.error || "Unable to remove this dress. Please try again.");
        return;
      }
      setItems(current => current.filter(item => item.id !== i.id));
      setNote(result.warning || "Dress removed from your shop.");
    } catch {
      setNote("Network error. Check your connection and try again.");
    } finally {
      setRemovingId("");
    }
  }

  if (!uid) {
    return <main className="seller-auth">
      <section className="auth-story">
        <a className="auth-brand" href="/">Thrift <span>Mirror</span><i aria-hidden="true">®</i></a>
        <div className="auth-story-copy">
          <p className="auth-eyebrow"><span /> SELLER STUDIO <span className="auth-eyebrow-divider">/</span> MADE FOR THE RARE FIND</p>
          <h1>Good finds deserve a <em>second look.</em></h1>
          <p className="auth-story-description">A thoughtful little corner for your one-of-one pieces. Set up your shop, share it with your people, and let them find their next favourite.</p>
          <div className="auth-stamp" aria-hidden="true"><span>ONE</span><span>OF</span><span>ONE</span></div>
        </div>
        <p className="auth-story-foot">UNIQUE PIECES. NEW STORIES. YOUR SHOP.</p>
      </section>

      <section className="auth-panel" aria-labelledby="auth-title">
        <div className="auth-panel-heading">
          <p className="auth-kicker">{authMode === "sign-in" ? "WELCOME BACK" : "A GOOD PLACE TO START"}</p>
          <h2 id="auth-title">{authMode === "sign-in" ? "Your shop awaits." : "Make it yours."}</h2>
          <p>{authMode === "sign-in" ? "Sign in to pick up where you left off." : "Create your seller account and bring your finds to life."}</p>
        </div>

        {note && <p className="auth-message" role="status">{note}</p>}

        <form className="auth-form" onSubmit={authenticate}>
          <label>Email address<input name="email" type="email" placeholder="you@example.com" autoComplete="email" required /></label>
          <label>Password<input name="password" type="password" placeholder={authMode === "sign-in" ? "Enter your password" : "At least 8 characters"} minLength={8} autoComplete={authMode === "sign-in" ? "current-password" : "new-password"} required /></label>
          {authMode === "sign-up" && <label>Confirm password<input name="confirmPassword" type="password" placeholder="Enter your password again" minLength={8} autoComplete="new-password" required /></label>}
          <button className="auth-submit" type="submit" disabled={authBusy}>
            {authBusy ? "Please wait..." : authMode === "sign-in" ? "Sign in" : "Create account"}
            {!authBusy && <span aria-hidden="true">↗</span>}
          </button>
        </form>

        <p className="auth-switch">
          {authMode === "sign-in" ? "New to Thrift Mirror?" : "Already have an account?"}
          <button className="text-button auth-switch-action" type="button" disabled={authBusy} onClick={() => { setAuthMode(authMode === "sign-in" ? "sign-up" : "sign-in"); setNote(""); }}>
            {authMode === "sign-in" ? "Create an account" : "Sign in"}
          </button>
        </p>
        <a className="auth-home-link" href="/">← Back to Thrift Mirror</a>
      </section>
    </main>;
  }

  return <main className="seller-dashboard">
    <header className="dashboard-nav">
      <a className="site-wordmark" href="/">Thrift <span>Mirror</span><i aria-hidden="true">®</i></a>
      <button className="dashboard-signout" type="button" onClick={signOut} disabled={authBusy}>Sign out <span aria-hidden="true">↗</span></button>
    </header>
    {note && <p className="dashboard-message" role="status">{note}</p>}
    {!shop ? <section className="setup-shell">
      <p className="section-eyebrow"><span /> FIRST THINGS FIRST</p>
      <h1>Let&apos;s make a home for your finds.</h1>
      <p>Give your shop a name and a way for buyers to reach you.</p>
      <form className="seller-form" onSubmit={e => submit(e, async f => await sb.from("shops").insert({ name: f.get("name"), whatsapp: String(f.get("wa")).replace(/\D/g, "").replace(/^0/, "234") }))}>
        <label>Shop name<input name="name" placeholder="The Sunday Rail" required /></label>
        <label>WhatsApp number<input name="wa" type="tel" autoComplete="tel" placeholder="Your number" required /></label>
        <button className="button-primary">Open your shop <span aria-hidden="true">↗</span></button>
      </form>
    </section> : <>
      <section className="dashboard-heading">
        <div>
          <p className="section-eyebrow"><span /> SELLER STUDIO <span className="auth-eyebrow-divider">/</span> YOUR RAIL</p>
          <h1>{shop.name}</h1>
          <p>One-of-one pieces, ready for their next chapter.</p>
        </div>
        <button className="button-primary" type="button" onClick={() => { navigator.clipboard.writeText(`${location.origin}/s/${shop.id}`); setNote("Link copied"); }}>
          Copy shop link <span aria-hidden="true">↗</span>
        </button>
      </section>

      <div className="dashboard-grid">
        <section className="inventory-compose">
          <div className="dashboard-section-heading"><span className="interaction-index">+</span><div><h2>Add to the rail</h2><p>Each piece gets one chance to be found.</p></div></div>
          <form className="seller-form" onSubmit={e => submit(e, async f => {
            const path = `${uid}/${crypto.randomUUID()}.jpg`;
            const up = await sb.storage.from("items").upload(path, await shrink(f.get("photo") as File), { contentType: "image/jpeg" });
            if (up.error) return up;
            return await sb.from("items").insert({ shop_id: shop.id, title: f.get("title"), price: Number(f.get("price")), image_url: sb.storage.from("items").getPublicUrl(path).data.publicUrl });
          }, "Item added")}>
            <label>Photo<input name="photo" type="file" accept="image/*" required /></label>
            <label>Piece name<input name="title" placeholder="What makes it special?" required /></label>
            <label>Price in naira<input name="price" type="number" min="1" placeholder="0" required /></label>
            <button className="button-primary">Add piece <span aria-hidden="true">↗</span></button>
          </form>
        </section>

        <section className="seller-inventory">
          <div className="inventory-heading">
            <div><p className="section-eyebrow"><span /> YOUR COLLECTION</p><h2>On the rail</h2></div>
            <span className="item-count">{items.length} {items.length === 1 ? "PIECE" : "PIECES"}</span>
          </div>
          {!items.length && <div className="inventory-empty"><span aria-hidden="true">✳</span><h3>Your rail is waiting.</h3><p>Add your first one-of-one piece to get started.</p></div>}
          <div className="inventory-list">{items.map(i => {
            const h = holds.find(x => x.id === i.held_by);
            return <article className="inventory-item" key={i.id}>
              <img src={i.image_url} alt="" />
              <div className="inventory-item-info">
                <span className={`product-status status-${state(i).toLowerCase().replace(" ", "-")}`}><span />{state(i)}</span>
                <h3>{i.title}</h3>
                <p>₦{i.price.toLocaleString()}{h && !i.sold ? ` · ${h.name}, ${h.phone}${state(i) === "Available" ? " (expired)" : ""}` : ""}</p>
                {!i.sold && <div className="inventory-actions">
                  <button type="button" onClick={() => act(i, "paid")}>Paid</button>
                  {i.held_by && <button type="button" className="release-action" onClick={() => act(i, "release")}>Release</button>}
                </div>}
                <div className="inventory-actions">
                  <button type="button" className="remove-action" onClick={() => remove(i)} disabled={removingId === i.id}>
                    {removingId === i.id ? "Removing…" : "Remove dress"}
                  </button>
                </div>
              </div>
            </article>;
          })}</div>
        </section>
      </div>
    </>}
  </main>;
}
