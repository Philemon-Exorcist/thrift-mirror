export default function Offline() {
  return <main className="route-empty">
    <a className="site-wordmark" href="/">Thrift <span>Mirror</span><i aria-hidden="true">®</i></a>
    <section className="empty-card offline-card">
      <p className="section-eyebrow"><span /> CONNECTION LOST</p>
      <div className="offline-mark" aria-hidden="true">↗</div>
      <h1>You&apos;re out of signal.</h1>
      <p>Your saved pages are still here. Try-on and holds will be ready when you&apos;re back online.</p>
      <a className="button-primary" href="/">Try again <span aria-hidden="true">↻</span></a>
    </section>
  </main>;
}
