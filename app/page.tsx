import type { Metadata } from "next";
import Image from "next/image";
import "./landing.css";

export const metadata: Metadata = {
  title: "Thrift Mirror | Try on secondhand clothes",
  description: "Open a seller’s wardrobe, try a thrift find on with your photo, and hold it while you arrange payment. Sellers can open their own wardrobe to share.",
};

const buyerSteps = [
  { title: "Browse the wardrobe", text: "Open the link your seller shared. Browse the rail, check prices, and filter for available pieces." },
  { title: "Try a piece on", text: "Choose a garment and upload your photo to see an AI preview of how it looks on you." },
  { title: "Hold your find", text: "Reserve an available piece for 30 minutes while you arrange payment with the seller on WhatsApp." },
];

export default function Home() {
  return <main className="landing" id="top">
    <header className="landing-header landing-width">
      <a className="landing-wordmark" href="/">Thrift <i>Mirror</i></a>
      <nav aria-label="Main navigation">
        <a href="#how-it-works">Buyer guide</a>
        <a className="landing-studio-link" href="/seller">Seller Studio <span aria-hidden="true">↗</span></a>
      </nav>
    </header>

    <section className="landing-hero landing-width" aria-labelledby="landing-title">
      <div className="landing-intro">
        <h1 id="landing-title">Your thrift <em>fitting room.</em></h1>
        <p>Step inside a seller’s wardrobe, try on a find with your photo, and hold it while you pay.</p>
        <div className="landing-actions">
          <a className="landing-button" href="/seller">Open your shop <span aria-hidden="true">↗</span></a>
          <a className="landing-text-link" href="#how-it-works">How to try on <span aria-hidden="true">↓</span></a>
        </div>
      </div>
      <div className="landing-photo">
        <Image src="/wardrobe-editorial.webp" alt="A shopper looking through a rail of vintage clothes" fill priority sizes="(max-width: 760px) 100vw, (max-width: 1500px) 52vw, 720px" />
      </div>
    </section>

    <section className="landing-guide landing-width" id="how-it-works" aria-labelledby="buyer-guide">
      <h2 id="buyer-guide">Shopping a shared wardrobe</h2>
      <ol className="landing-steps">
        {buyerSteps.map(step => <li key={step.title}><h3>{step.title}</h3><p>{step.text}</p></li>)}
      </ol>
    </section>

    <section className="landing-sellers landing-width" aria-labelledby="seller-guide">
      <div><h2 id="seller-guide">Have a rail of your own?</h2>
        <p>Upload your pieces, set prices in naira, and share one wardrobe link. Manage holds and mark payments in Seller Studio.</p>
      </div>
      <a className="landing-button" href="/seller">Go to Seller Studio <span aria-hidden="true">↗</span></a>
    </section>
    <footer className="landing-footer landing-width"><span className="landing-wordmark">Thrift <i>Mirror</i></span><a href="#top">Back to top <span aria-hidden="true">↑</span></a></footer>
  </main>;
}
