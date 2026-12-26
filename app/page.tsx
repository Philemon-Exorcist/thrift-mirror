export default function Home() {
  return <main className="home-page">
    <header className="public-nav">
      <a className="site-wordmark" href="/">Thrift <span>Mirror</span><i aria-hidden="true">®</i></a>
      <nav aria-label="Main navigation">
        <a href="#how-it-works">How it works</a>
        <a className="nav-cta" href="/seller">Seller studio <span aria-hidden="true">↗</span></a>
      </nav>
    </header>

    <section className="home-hero">
      <div className="home-copy">
        <p className="section-eyebrow"><span /> ONE-OF-ONE LOOKS BETTER ON YOU</p>
        <h1>Thrift is better when it <em>fits you.</em></h1>
        <p className="home-intro">The pieces you find once should feel like they were waiting for you. Try one on, then hold it while you sort out the details.</p>
        <div className="home-actions">
          <a className="button-primary" href="/seller">Open your shop <span aria-hidden="true">↗</span></a>
          <a className="button-secondary" href="#how-it-works">See how it works <span aria-hidden="true">↓</span></a>
        </div>
        <p className="home-caption">A SMALLER, MORE PERSONAL WAY TO FIND YOUR NEXT FAVOURITE.</p>
      </div>

      <div className="home-art" role="img" aria-label="A one-of-one thrift tag illustration">
        <div className="art-orbit art-orbit-one" />
        <div className="art-orbit art-orbit-two" />
        <div className="art-sun" />
        <div className="art-hanger" aria-hidden="true"><span /></div>
        <div className="art-tag">
          <span className="art-tag-top">THRIFT / MIRROR</span>
          <span className="art-tag-number">01<span>/</span>01</span>
          <span className="art-tag-bottom">FOUND ONCE<br />WORN YOUR WAY</span>
          <span className="art-tag-hole" />
        </div>
        <span className="art-note">THE RARE FIND<br />IS OUT THERE</span>
      </div>
    </section>

    <section className="how-section" id="how-it-works">
      <div className="how-heading">
        <p className="section-eyebrow"><span /> THE GOOD PART</p>
        <h2>Found it. <em>Felt it.</em> Held it.</h2>
        <p>One easy little journey from a seller&apos;s rail to your new favourite.</p>
      </div>
      <div className="how-steps">
        <article className="how-step">
          <span className="step-number">01</span>
          <h3>Find the one</h3>
          <p>Browse a seller&apos;s hand-picked pieces. Every item is a one-off, so the one you love is the one.</p>
        </article>
        <article className="how-step">
          <span className="step-number">02</span>
          <h3>See it on you</h3>
          <p>Try the piece on with a photo, then decide if it feels like yours.</p>
        </article>
        <article className="how-step">
          <span className="step-number">03</span>
          <h3>Keep it close</h3>
          <p>Hold it for 30 minutes while you arrange payment directly with the seller.</p>
        </article>
      </div>
    </section>

    <footer className="home-footer">
      <a className="site-wordmark" href="/">Thrift <span>Mirror</span><i aria-hidden="true">®</i></a>
      <p>Good finds deserve a second look.</p>
      <a href="/seller">Make a seller account <span aria-hidden="true">↗</span></a>
    </footer>
  </main>;
}
