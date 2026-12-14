import Link from "next/link";
import { Suspense } from "react";
import Halftone from "@/components/Halftone";
import Aura from "@/components/Aura";
import TopBar from "@/components/TopBar";
import Footer from "@/components/Footer";
import TraderSearch from "@/components/TraderSearch";
import { FreshCalls, Slab } from "@/components/HomeFeeds";
import { PINNED } from "@/lib/demo";

export default function Home() {
  return (
    <main>
      <section className="hero">
        <Halftone />
        <Aura />
        <TopBar />
        <div className="wrap hero-body">
          <h1 className="rise">They posted the call. Did it <span className="strike">survive</span>?</h1>
          <p className="lede rise" style={{ ["--i" as string]: 1 }}>Pick a trader. We autopsy every call against the position behind it.</p>
          <div className="rise search-rise" style={{ ["--i" as string]: 2 }}><TraderSearch /></div>
          <div className="cases rise" style={{ ["--i" as string]: 3 }}>
            <span className="mono">or open a famous file</span>
            {PINNED.map((p) => (
              <Link key={p.slug} href={"/t/" + p.slug} className="halo small" data-magnet>
                <span className="glow" aria-hidden="true" />{p.name}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="band" id="recent">
        <div className="wrap">
          <h2>Fresh calls on the table.</h2>
          <Suspense fallback={<div className="tags" style={{ marginTop: 28 }}><div className="skeleton" /><div className="skeleton" /><div className="skeleton" /></div>}>
            <FreshCalls />
          </Suspense>
        </div>
      </section>

      <section className="band" id="slab">
        <div className="wrap">
          <h2>On the slab.</h2>
          <p className="method-lede" style={{ marginTop: 14 }}>Centaur&rsquo;s Leaders&rsquo; Book: 30 tracked traders ranked by median 30-day return this year. Open any file.</p>
          <Suspense fallback={<div className="roster" style={{ marginTop: 28 }}><div className="skeleton" /><div className="skeleton" /></div>}>
            <Slab />
          </Suspense>
        </div>
      </section>

      <section className="band" id="method">
        <div className="wrap method-grid">
          <div className="method-head">
            <h2>How the autopsy works</h2>
            <p className="method-lede">Every number is a Centaur field or simple arithmetic on one. Where Centaur has no value, we show a dash, not a guess.</p>
          </div>
          <ol className="rules">
            <li>
              <div className="rule-top"><h3>The call</h3><span className="pill">source</span></div>
              <p>Each position&rsquo;s opening event links to the post that called it. We show the post and link to the original.</p>
              <code className="formula">POST /v2/positions/query + opening_sources</code>
            </li>
            <li>
              <div className="rule-top"><h3>The result</h3><span className="pill">derived</span></div>
              <p>Closed calls use the closing event&rsquo;s price. Open calls use Centaur&rsquo;s live mark. Shorts count the other way.</p>
              <code className="formula">result = side × (exit ÷ entry − 1)</code>
            </li>
            <li>
              <div className="rule-top"><h3>The verdict</h3><span className="pill">rule</span></div>
              <p>Up 2% or more: held up. Down 2% or more: died. In between: flatlined. Open calls are still breathing or still bleeding.</p>
              <code className="formula">band = ±2%</code>
            </li>
            <li>
              <div className="rule-top"><h3>Cause of death</h3><span className="pill">rule</span></div>
              <p>We compare the exit with Centaur&rsquo;s 7-day and 30-day marks from the call. Green 30 days later after a losing exit means shaken out. Worse than the 7-day mark means rode it down.</p>
              <code className="formula">shaken: result &lt; 0 and 30D &gt; 0</code>
            </li>
            <li>
              <div className="rule-top"><h3>The grade</h3><span className="pill">centaur stats</span></div>
              <p>From Centaur&rsquo;s 30-day time-based performance: win rate and average return over all scored positions.</p>
              <code className="formula">A: win ≥ 60% and avg ≥ 3%</code>
            </li>
            <li>
              <div className="rule-top"><h3>The window</h3><span className="pill">limit</span></div>
              <p>Case files cover positions opened in the API&rsquo;s history window (90 days on a standard key), plus every position still open.</p>
              <code className="formula">GET /v2/positions/open</code>
            </li>
          </ol>
        </div>
      </section>
      <Footer />
    </main>
  );
}
