"use client";

import { useEffect, useState, type FormEvent, type FormEventHandler, type ReactNode } from "react";
import { state, type Item, type ItemStatus } from "@/lib/db";
import "./dashboard.css";

export type SellerShop = { id: string; name: string };
export type SellerHold = { id: string; item_id: string; name: string; phone: string };
export type ItemAction = "paid" | "release" | "remove";

type Section = "showcase" | "orders" | "add";
type OrderStatus = "On hold" | "Expired" | "Paid" | "Closed";
const sections = [
  { id: "showcase", label: "Showcase", description: "Manage the pieces in your wardrobe." },
  { id: "orders", label: "Orders", description: "Track buyer holds and confirm payments." },
  { id: "add", label: "Add clothes", description: "Publish a new piece to your wardrobe." },
] as const;

type Props = {
  shop: SellerShop;
  items: Item[];
  holds: SellerHold[];
  note: string;
  loadError: string;
  formBusy: boolean;
  authBusy: boolean;
  pending: { id: string; action: ItemAction } | null;
  onAdd: (event: FormEvent<HTMLFormElement>) => Promise<boolean>;
  onAction: (item: Item, action: ItemAction) => Promise<void>;
  onSignOut: () => void;
  onCopy: () => void;
};

function Status({ value }: { value: ItemStatus | OrderStatus }) {
  return <span className="studio-status" data-status={value}><span aria-hidden="true" />{value}</span>;
}

function Empty({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return <div className="studio-empty"><h2>{title}</h2><p>{children}</p>{action}</div>;
}

function AddClothes({ onSubmit, busy }: { onSubmit: FormEventHandler<HTMLFormElement>; busy: boolean }) {
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState("");

  useEffect(() => {
    if (!photo) {
      setPreview("");
      return;
    }
    const image = URL.createObjectURL(photo);
    setPreview(image);
    return () => URL.revokeObjectURL(image);
  }, [photo]);

  return <form className="studio-upload studio-panel" onSubmit={onSubmit}>
    <fieldset disabled={busy}>
      <div className="studio-upload-photo">
        <label htmlFor="garment-photo">Garment photo</label>
        <div className="studio-photo-preview">
          {preview ? <img src={preview} alt="Selected garment preview" /> : <span aria-hidden="true" className="studio-icon" data-icon="add" />}
        </div>
        <input id="garment-photo" name="photo" type="file" accept="image/*" onChange={e => setPhoto(e.target.files?.[0] ?? null)} required />
        <p>Use a clear photo of the full garment so buyers can try it on.</p>
      </div>
      <div className="studio-upload-details">
        <label>Piece name<input name="title" placeholder="e.g. Linen wrap dress" required /></label>
        <label>Price in naira<input name="price" type="number" min="1" max="2147483647" step="1" placeholder="0" required /></label>
        <button className="studio-button studio-primary" type="submit">{busy ? "Publishing…" : "Publish piece"} <span aria-hidden="true">↗</span></button>
      </div>
    </fieldset>
  </form>;
}

export default function Dashboard({ shop, items, holds, note, loadError, formBusy, authBusy, pending, onAdd, onAction, onSignOut, onCopy }: Props) {
  const [section, setSection] = useState<Section>("showcase");
  const [filter, setFilter] = useState<ItemStatus | "All">("All");
  const [query, setQuery] = useState("");
  const heading = sections.find(entry => entry.id === section)!;
  const now = Date.now();
  const inventory = items.map(item => ({ item, status: state(item, now) }));
  const itemsById = new Map(inventory.map(entry => [entry.item.id, entry]));
  const visibleItems = inventory.filter(({ item, status }) => (filter === "All" || status === filter)
    && item.title.toLowerCase().includes(query.trim().toLowerCase()));
  const orders = holds.flatMap(hold => {
    const entry = itemsById.get(hold.item_id);
    if (!entry) return [];
    const { item, status } = entry;
    const orderStatus: OrderStatus = item.held_by !== hold.id ? "Closed" : status === "Sold" ? "Paid" : status === "Available" ? "Expired" : "On hold";
    return [{ hold, item, status: orderStatus }];
  });
  const activeOrders = orders.filter(order => order.status === "On hold");
  const orderedHolds = [
    ...activeOrders.sort((a, b) => Date.parse(a.item.held_until!) - Date.parse(b.item.held_until!)),
    ...orders.filter(order => order.status !== "On hold"),
  ];
  const wardrobe = `/s/${shop.id}`;

  function openSection(next: Section) {
    if (next === section) return;
    setSection(next);
    window.scrollTo(0, 0);
  }

  return <main className="studio">
    <aside className="studio-sidebar" aria-label="Seller Studio">
      <a className="site-wordmark studio-brand" href="/">Thrift <span>Mirror</span><i aria-hidden="true">®</i></a>
      <div className="studio-shop">
        <span className="studio-avatar" aria-hidden="true">{shop.name.trim().charAt(0).toUpperCase() || "T"}</span>
        <div><strong>{shop.name}</strong><small>Seller Studio</small></div>
      </div>
      <nav className="studio-nav" aria-label="Dashboard sections">
        {sections.map(({ id, label }) => <button key={id} type="button" aria-current={section === id ? "page" : undefined} onClick={() => openSection(id)}>
          <span className="studio-icon" data-icon={id} aria-hidden="true" />{label}
          {id === "orders" && activeOrders.length > 0 && <span className="studio-nav-count" aria-label={`${activeOrders.length} active holds`}>{activeOrders.length}</span>}
        </button>)}
      </nav>
      <div className="studio-sidebar-footer">
        <a href={wardrobe} target="_blank" rel="noreferrer">View wardrobe <span aria-hidden="true">↗</span></a>
        <button type="button" onClick={onSignOut} disabled={authBusy}>Sign out</button>
      </div>
    </aside>

    <div className="studio-workspace">
      <header className="studio-header">
        <button className="studio-button studio-secondary" type="button" onClick={onCopy}>Copy shop link <span aria-hidden="true">↗</span></button>
      </header>
      <div className="studio-content">
        <div className="studio-heading">
          <div><h1>{heading.label}</h1><p>{heading.description}</p></div>
          {section === "showcase" && <button className="studio-button studio-primary" type="button" onClick={() => openSection("add")}><span aria-hidden="true">+</span> Add clothes</button>}
        </div>
        {loadError && <p className="dashboard-message" role="status">{loadError}</p>}
        {note && <p className="dashboard-message" role="status">{note}</p>}

        {section === "showcase" && <>
          <div className="studio-metrics" aria-label="Inventory totals">
            {(["All", "Available", "On hold", "Sold"] as const).map(status => <button key={status} type="button" aria-pressed={filter === status} onClick={() => setFilter(status)}>
              <span><i data-status={status} aria-hidden="true" />{status === "All" ? "All pieces" : status}</span>
              <strong>{status === "All" ? items.length : inventory.filter(entry => entry.status === status).length}</strong>
            </button>)}
          </div>
          <section className="studio-panel" aria-labelledby="inventory-heading">
            <div className="studio-panel-head">
              <h2 id="inventory-heading">Inventory</h2>
              <input className="studio-search" type="search" aria-label="Search inventory" placeholder="Search pieces" value={query} onChange={e => setQuery(e.target.value)} />
            </div>
            {!items.length ? <Empty title="Your wardrobe is empty" action={<button className="studio-button studio-primary" type="button" onClick={() => openSection("add")}>Add your first piece</button>}>Upload a garment to start sharing your shop.</Empty>
              : !visibleItems.length ? <Empty title="No matching pieces">Try a different status or search term.</Empty>
                : <ul className="studio-list">
                  {visibleItems.map(({ item, status }) => <li className="studio-row" key={item.id}>
                    <div className="studio-garment"><img src={item.image_url} alt="" loading="lazy" /><div><h3>{item.title}</h3><p>₦{item.price.toLocaleString("en-NG")}</p></div></div>
                    <Status value={status} />
                    <div className="studio-actions">
                      {status !== "Sold" && !item.held_by && <button className="studio-button studio-secondary" type="button" disabled={!!pending} onClick={() => onAction(item, "paid")}>{pending?.id === item.id && pending.action === "paid" ? "Saving…" : "Mark paid"}</button>}
                      {status !== "Sold" && item.held_by && <button className="studio-button studio-secondary" type="button" onClick={() => openSection("orders")}>View orders</button>}
                      <button className="studio-button studio-danger" type="button" aria-label={`Remove ${item.title}`} disabled={!!pending} onClick={() => onAction(item, "remove")}>{pending?.id === item.id && pending.action === "remove" ? "Removing…" : "Remove"}</button>
                    </div>
                  </li>)}
                </ul>}
          </section>
        </>}

        {section === "orders" && <section className="studio-panel" aria-labelledby="holds-heading">
          <div className="studio-panel-head"><h2 id="holds-heading">Buyer holds</h2><span className="studio-hold-count">{activeOrders.length} active · {orders.length} total</span></div>
          {!orders.length ? <Empty title="No holds yet">Buyer holds will appear here when someone reserves a piece.</Empty>
            : <ul className="studio-list">
              {orderedHolds.map(({ hold, item, status }) => <li className="studio-row studio-order" key={hold.id}>
                <div className="studio-garment"><img src={item.image_url} alt="" loading="lazy" /><div><h3>{item.title}</h3><p>₦{item.price.toLocaleString("en-NG")}</p></div></div>
                <div className="studio-buyer"><strong>{hold.name}</strong><a href={`https://wa.me/${hold.phone}`} target="_blank" rel="noreferrer">+{hold.phone} <span aria-hidden="true">↗</span></a></div>
                <div className="studio-deadline"><Status value={status} />{status === "On hold" && item.held_until && <time dateTime={item.held_until}>Until {new Date(item.held_until).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time>}</div>
                {(status === "On hold" || status === "Expired") && <div className="studio-actions">
                  <button className="studio-button studio-primary" type="button" disabled={!!pending} onClick={() => onAction(item, "paid")}>{pending?.id === item.id && pending.action === "paid" ? "Saving…" : "Mark paid"}</button>
                  <button className="studio-button studio-secondary" type="button" disabled={!!pending} onClick={() => onAction(item, "release")}>{pending?.id === item.id && pending.action === "release" ? "Releasing…" : "Release"}</button>
                </div>}
              </li>)}
            </ul>}
        </section>}

        {section === "add" && <AddClothes busy={formBusy} onSubmit={async event => {
          if (await onAdd(event)) {
            setFilter("All");
            setQuery("");
            openSection("showcase");
          }
        }} />}
      </div>
    </div>
  </main>;
}
