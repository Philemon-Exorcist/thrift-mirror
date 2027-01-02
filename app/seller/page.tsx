"use client";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { dbIfConfigured, shrink, state, type Item } from "@/lib/db";
import Dashboard, { type ItemAction, type SellerHold, type SellerShop } from "./dashboard";
type AuthMode = "sign-in" | "sign-up";
type SellerData = { owner: string; shop: SellerShop | null; items: Item[]; holds: SellerHold[] };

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
  const sb = useMemo(dbIfConfigured, []);
  if (!sb) {
    return <main className="route-empty">
      <a className="site-wordmark" href="/">Thrift <span>Mirror</span><i aria-hidden="true">®</i></a>
      <section className="empty-card">
        <h1>Seller Studio is unavailable.</h1>
        <p>Seller sign-in requires a Supabase connection.</p>
        {process.env.NODE_ENV === "development" && <p>Set <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in <code>.env.local</code>, then restart the dev server.</p>}
        <a className="button-primary" href="/">Back to Thrift Mirror <span aria-hidden="true">↗</span></a>
      </section>
    </main>;
  }
  return <SellerStudio sb={sb} />;
}

function SellerStudio({ sb }: { sb: SupabaseClient }) {
  const [uid, setUid] = useState("");
  const [sellerData, setSellerData] = useState<SellerData>();
  const [loadError, setLoadError] = useState("");
  const loadRequest = useRef<AbortController | null>(null);
  const [note, setNote] = useState("");
  const [authMode, setAuthMode] = useState<AuthMode>("sign-in");
  const [authBusy, setAuthBusy] = useState(false);
  const [formBusy, setFormBusy] = useState(false);
  const [pending, setPending] = useState<{ id: string; action: ItemAction } | null>(null);
  const data = sellerData?.owner === uid ? sellerData : undefined;
  const shop = data?.shop;

  function clearSellerState() {
    loadRequest.current?.abort();
    setUid("");
    setSellerData(undefined);
    setLoadError("");
    setNote("");
  }

  const load = useCallback(async (owner: string) => {
    loadRequest.current?.abort();
    const request = new AbortController();
    loadRequest.current = request;
    const { signal } = request;
    try {
      const { data: shop, error } = await sb.from("shops").select("id,name").eq("owner", owner).abortSignal(signal).maybeSingle();
      if (error) throw error;
      let items: Item[] = [];
      let holds: SellerHold[] = [];
      if (shop) {
        const [inventory, orders] = await Promise.all([
          sb.from("items").select("*").eq("shop_id", shop.id).order("created_at", { ascending: false }).abortSignal(signal),
          sb.from("holds").select("id,item_id,name,phone,items!inner(shop_id)").eq("items.shop_id", shop.id).abortSignal(signal),
        ]);
        if (inventory.error || orders.error) throw inventory.error ?? orders.error;
        items = inventory.data ?? [];
        holds = orders.data ?? [];
      }
      if (!signal.aborted) {
        setSellerData({ owner, shop, items, holds });
        setLoadError("");
      }
    } catch {
      if (!signal.aborted) setLoadError("We couldn’t refresh your shop. Retrying shortly.");
    }
  }, [sb]);

  useEffect(() => {
    const { data } = sb.auth.onAuthStateChange((_, s) => {
      if (s) {
        setUid(s.user.id);
      } else {
        clearSellerState();
      }
    });
    return () => data.subscription.unsubscribe();
  }, [sb]);

  useEffect(() => {
    if (!uid) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      await load(uid);
      if (!stopped) timer = setTimeout(poll, 5000);
    }
    void poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
      loadRequest.current?.abort();
    };
  }, [uid, load]);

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
    if (formBusy) return false;
    const form = e.currentTarget;
    const fields = new FormData(form);
    setFormBusy(true);
    setNote("");
    try {
      const { error } = await run(fields);
      if (error) {
        setNote(error.message);
        return false;
      }
      form.reset();
      setNote(ok);
      await load(uid);
      return true;
    } catch {
      setNote("Unable to save your changes. Please try again.");
      return false;
    } finally {
      setFormBusy(false);
    }
  }

  async function updateItem(item: Item, action: ItemAction) {
    if (pending) return;
    if (action === "remove") {
      const warning = state(item) === "On hold" ? " This will also cancel its active hold." : "";
      if (!window.confirm(`Remove "${item.title}" from your shop?${warning}`)) return;
    }

    setPending({ id: item.id, action });
    setNote("");
    try {
      const { data, error } = await sb.auth.getSession();
      if (error || !data.session) {
        setNote("Your session expired. Sign in again to manage your pieces.");
        return;
      }
      const response = await fetch(`/api/items/${item.id}`, {
        method: action === "remove" ? "DELETE" : "POST",
        headers: { Authorization: `Bearer ${data.session.access_token}`, "Content-Type": "application/json" },
        body: action === "remove" ? undefined : JSON.stringify({ action, holdId: item.held_by }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setNote(result.error || "Unable to update this piece. Please try again.");
      } else {
        const message = action === "remove" ? "Piece removed from your wardrobe." : action === "paid" ? "Marked as paid." : "Hold released.";
        setNote(result.warning || message);
      }
      await load(uid);
    } catch {
      setNote("Network error. Check your connection and try again.");
    } finally {
      setPending(null);
    }
  }

  async function copyShopLink() {
    if (!shop) return;
    const url = new URL(`/s/${shop.id}`, location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
      setNote("Shop link copied.");
    } catch {
      window.prompt("Copy your shop link", url);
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

  if (shop && data) return <Dashboard
    key={shop.id}
    shop={shop}
    items={data.items}
    holds={data.holds}
    note={note}
    loadError={loadError}
    formBusy={formBusy}
    authBusy={authBusy}
    pending={pending}
    onSignOut={signOut}
    onCopy={copyShopLink}
    onAction={updateItem}
    onAdd={event => submit(event, async fields => {
      const title = String(fields.get("title")).trim();
      if (!title) return { error: { message: "Enter a name for this piece." } };
      const path = `${uid}/${crypto.randomUUID()}.jpg`;
      const storage = sb.storage.from("items");
      const photo = await shrink(fields.get("photo") as File);
      const upload = await storage.upload(path, photo, { contentType: "image/jpeg" });
      if (upload.error) return upload;
      return await sb.from("items").insert({
        shop_id: shop.id,
        title,
        price: Number(fields.get("price")),
        image_url: storage.getPublicUrl(path).data.publicUrl,
      });
    }, "Piece published to your wardrobe.")}
  />;

  return <main className="seller-dashboard">
    <header className="dashboard-nav">
      <a className="site-wordmark" href="/">Thrift <span>Mirror</span><i aria-hidden="true">®</i></a>
      <button className="dashboard-signout" type="button" onClick={signOut} disabled={authBusy}>Sign out <span aria-hidden="true">↗</span></button>
    </header>
    {note && <p className="dashboard-message" role="status">{note}</p>}
    <section className="setup-shell">
      {data ? <>
        <h1>Open your wardrobe</h1>
        <p>Give your shop a name and add the WhatsApp number buyers can use to reach you.</p>
        <form className="seller-form" onSubmit={event => submit(event, async fields => await sb.from("shops").insert({
          name: String(fields.get("name")).trim(),
          whatsapp: String(fields.get("wa")).replace(/\D/g, "").replace(/^0/, "234"),
        }))}>
          <label>Shop name<input name="name" placeholder="The Sunday Rail" required /></label>
          <label>WhatsApp number<input name="wa" type="tel" autoComplete="tel" placeholder="Your number" required /></label>
          <button className="button-primary" disabled={formBusy}>{formBusy ? "Opening…" : "Open your shop"} <span aria-hidden="true">↗</span></button>
        </form>
      </> : <><h1>Seller Studio</h1><p role="status">{loadError || "Loading your shop…"}</p></>}
    </section>
  </main>;
}
