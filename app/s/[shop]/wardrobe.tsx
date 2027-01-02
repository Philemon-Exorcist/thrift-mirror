"use client";

import { useEffect, useState } from "react";
import { state, type Item } from "@/lib/db";
import "./wardrobe.css";

type Garment = Pick<Item, "id" | "title" | "price" | "image_url" | "sold" | "held_until">;
const filters = ["All pieces", "Available", "On hold", "Sold"] as const;

export default function Wardrobe({ shopName, items, asOf }: { shopName: string; items: Garment[]; asOf: number }) {
  const [filter, setFilter] = useState<(typeof filters)[number]>("All pieces");
  const [now, setNow] = useState(asOf);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(timer);
  }, []);

  const garments = items.map(item => ({ item, status: state(item, now) }));
  const visible = garments.filter(({ status }) => filter === "All pieces" || filter === status);

  return <main className="wardrobe">
    <header className="wardrobe-nav">
      <a className="site-wordmark" href="/">Thrift <span>Mirror</span><i aria-hidden="true">®</i></a>
      <a className="wardrobe-browse" href="#wardrobe-rail">Browse the rail <span aria-hidden="true">↓</span></a>
    </header>

    <div className="wardrobe-shell">
      <div className="wardrobe-title">
        <p className="wardrobe-kicker">The wardrobe</p>
        <h1>{shopName}</h1>
        <p>Pick a piece to see how it looks on you.</p>
      </div>

      <section id="wardrobe-rail" className="wardrobe-collection" aria-label="Clothes rail">
        {items.length > 0 && <div className="wardrobe-tools">
          <div className="wardrobe-filters" role="group" aria-label="Filter by availability">
            {filters.map(option => <button type="button" key={option} aria-pressed={filter === option} onClick={() => setFilter(option)}>{option}</button>)}
          </div>
          <p role="status">{visible.length} {visible.length === 1 ? "piece" : "pieces"}</p>
        </div>}
        <div className="wardrobe-cabinet">
          {!visible.length ? <div className="wardrobe-empty">
            <div className="wardrobe-hanger" aria-hidden="true"><span /></div>
            <h2>{items.length ? `No ${filter.toLowerCase()} pieces` : "The rail is empty"}</h2>
            <p>{items.length ? "Choose another filter to keep browsing." : "Check back for the seller’s next additions."}</p>
            {items.length > 0 && <button type="button" onClick={() => setFilter("All pieces")}>Show all pieces</button>}
          </div> : <ul className="wardrobe-rail">
            {visible.map(({ item, status }) => <li className="wardrobe-piece" key={item.id}>
              <a href={`/i/${item.id}`} className="wardrobe-card">
                <div className="wardrobe-hanger" aria-hidden="true"><span /></div>
                <div className="wardrobe-photo">
                  <img src={item.image_url} alt="" loading="lazy" />
                  <span className="wardrobe-status" data-status={status}>{status}</span>
                </div>
                <div className="wardrobe-card-detail">
                  <h2>{item.title}</h2>
                  <p>₦{item.price.toLocaleString("en-NG")}</p>
                  <span className="wardrobe-action">{status === "Sold" ? "View piece" : "Try it on"} <span aria-hidden="true">↗</span></span>
                </div>
              </a>
            </li>)}
          </ul>}
        </div>
      </section>
    </div>
  </main>;
}
