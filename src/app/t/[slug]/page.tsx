import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import type { Metadata } from "next";
import TopBar from "@/components/TopBar";
import Footer from "@/components/Footer";
import ToeTag from "@/components/ToeTag";
import Segment from "@/components/Segment";
import CaseList from "@/components/CaseList";
import { CAUSE_LABEL, type Cause } from "@/lib/autopsy";
import { loadDossier, handle } from "@/lib/load";
import { compact, day, dur, spct } from "@/lib/format";
import { SITE_URL } from "@/lib/demo";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const img = "/api/card/" + slug;
  const name = slug.replace(/-/g, " ");
  return {
    title: "Autopsy of " + name + " — Trader Autopsy",
    description: "Every public call by " + name + " next to the position behind it, with a verdict.",
    openGraph: { images: [{ url: img, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", images: [img] },
  };
}

export default function TraderPage({ params }: { params: Params }) {
  return (
    <main>
      <TopBar />
      <div className="wrap">
        <Suspense fallback={<div className="page-head"><div className="skeleton" /><div className="skeleton" /></div>}>
          <Body params={params} />
        </Suspense>
      </div>
      <Footer />
    </main>
  );
}

async function Body({ params }: { params: Params }) {
  const { slug } = await params;
  await io();
  let d;
  try {
    d = await loadDossier(slug);
  } catch (e) {
    return (
      <div className="page-head">
        <h1>No file on that trader.</h1>
        <p className="muted">{(e as Error).message}</p>
        <Link href="/" className="halo small crumb" data-magnet><span className="glow" aria-hidden="true" />Search again</Link>
      </div>
    );
  }
  const { trader: t, report: r, cases } = d;
  const key = t.slug ?? String(t.id);
  const shareUrl = SITE_URL + "/t/" + key;
  const losers = (["shaken", "rode", "wrong"] as const).map((k) => ({ k, n: r.causes[k] }));
  const loserSum = losers.reduce((s, x) => s + x.n, 0);
  const top = [...losers].sort((a, b) => b.n - a.n)[0];
  const sentence =
    r.closed > 0
      ? t.name + "'s calls held up " + r.held + " of " + r.closed + " times." + (loserSum && top.n ? " Most common cause of death: " + CAUSE_LABEL[top.k].name + "." : "")
      : t.name + " has no closed calls in the window yet. " + r.open + " still open.";
  const tweet = "Autopsy of " + handle(t) + ": grade " + r.grade + ". " + (r.closed > 0 ? "Calls held up " + r.held + "/" + r.closed + ", median result " + spct(r.medianClosed) : r.open + " calls still open, median " + spct(r.medianOpen)) + ". Built on @centaur_io data.";
  const groups: { name: string; filter: (c: (typeof cases)[number]) => boolean }[] = [
    { name: "All", filter: () => true },
    { name: "Died", filter: (c) => c.verdict === "died" },
    { name: "Held up", filter: (c) => c.verdict === "held" },
    { name: "Open", filter: (c) => c.state === "open" },
  ];

  return (
    <>
      <div className="page-head">
        <span className="mono">case file {t.id}, {t.source?.platform?.toLowerCase()} {t.source?.handle ? "@" + t.source.handle : ""}{t.source?.audienceCount ? ", " + compact(t.source.audienceCount) + " followers" : ""}</span>
        <div className="who rise">
          {t.avatarUrl && <img src={t.avatarUrl} alt="" width={72} height={72} />}
          <h1>{t.name}</h1>
          <span className={"grade g-" + r.grade.toLowerCase()} title={r.gradeWhy}>{r.grade}</span>
        </div>
        <div className="stats rise" style={{ ["--i" as string]: 1 }}>
          <div className="stat"><b className="num">{r.held}/{r.closed}</b><span>closed calls that held up</span></div>
          <div className={"stat"}><b className={"num " + ((r.medianClosed ?? 0) >= 0 ? "alive" : "blood")}>{spct(r.medianClosed)}</b><span>median closed result</span></div>
          <div className="stat"><b className="num">{r.open}</b><span>calls still open, median {spct(r.medianOpen)}</span></div>
          <div className="stat"><b className="num">{r.winRate30 == null ? "—" : r.winRate30.toFixed(0) + "%"}</b><span>green 30 days after the call ({r.sample30} scored)</span></div>
        </div>
        <p className="verdict rise" style={{ ["--i" as string]: 2 }}>{sentence}</p>
        <p className="muted small">{r.gradeWhy}{r.bias ? " Bias: " + r.bias + "." : ""}</p>
      </div>

      <div className="layout2" style={{ paddingBottom: 24 }}>
        <div className="stack">
          <section className="panel">
            <h2 className="h2s">Cause of death</h2>
            <p className="muted">Why the {loserSum} losing closed calls lost, judged against the 7-day and 30-day marks.</p>
            {loserSum > 0 ? (
              <>
                <div className="split" aria-hidden="true">
                  {r.causes.shaken > 0 && <span className="p" style={{ flex: r.causes.shaken }} />}
                  {r.causes.rode > 0 && <span className="f" style={{ flex: r.causes.rode, animationDelay: "120ms" }} />}
                  {r.causes.wrong > 0 && <span className="x" style={{ flex: r.causes.wrong, animationDelay: "240ms" }} />}
                </div>
                <div className="split-key">
                  {([["shaken", "var(--blood)"], ["rode", "var(--ember)"], ["wrong", "var(--blush)"]] as [Exclude<Cause, null>, string][]).map(([k, c]) => (
                    <div key={k}><span className="k" style={{ ["--c" as string]: c }}>{CAUSE_LABEL[k].name}</span><b className="num">{r.causes[k]}</b><span>{CAUSE_LABEL[k].line}</span></div>
                  ))}
                </div>
              </>
            ) : (
              <p className="empty" style={{ marginTop: 14 }}>No losing closed calls in the window.</p>
            )}
            {(r.causes.early > 0 || r.causes.clean > 0) && (
              <p className="note" style={{ marginTop: 18 }}>Of the winners, {r.causes.early} {r.causes.early === 1 ? "was" : "were"} {CAUSE_LABEL.early.name}: closed green, but the 30-day mark was at least 5 points higher.</p>
            )}
          </section>
        </div>
        <aside className="stack">
          <section className="panel">
            <h2 className="h2s">Toe tag</h2>
            <p className="muted" style={{ marginBottom: 14 }}>Hover it. Share it.</p>
            <ToeTag shareUrl={shareUrl} imageUrl={"/api/card/" + key} tweet={tweet}>
              <div style={{ paddingLeft: "6%" }}><div className="mono">trader autopsy / {handle(t)}</div></div>
              <div style={{ paddingLeft: "6%" }}>
                <div className="t1">{t.name}, grade {r.grade}</div>
                <div className="t2 num">{r.closed > 0 ? r.held + "/" + r.closed + " held" : r.open + " open"}</div>
              </div>
              <div style={{ paddingLeft: "6%" }} className="mono">{r.closed > 0 ? "median " + spct(r.medianClosed) + ", typical hold " + dur(r.medianHeldMs ?? NaN) : "open book median " + spct(r.medianOpen)}</div>
            </ToeTag>
          </section>
        </aside>
      </div>

      <section style={{ paddingBlock: 24 }}>
        <h2 className="h2s">The timeline</h2>
        <p className="muted" style={{ marginBottom: 16 }}>
          {cases.length} calls{d.window ? ", opened " + day(d.window.gte) + " to " + day(d.window.lt) : ""}, plus older positions still open. Open any call for its autopsy.
        </p>
        <Segment options={groups.map((g) => g.name + " " + cases.filter(g.filter).length)} panels={groups.map((g) => <CaseList key={g.name} cases={cases.filter(g.filter)} slug={key} />)} />
      </section>

      <section style={{ paddingBlock: 24 }}>
        <details className="method">
          <summary>Sources for this file</summary>
          <div className="inner">
            <p>Trader: <code>GET /v2/traders</code>. Stats and grade: <code>GET /v2/traders/stats?traderIds={t.id}</code> (30D window). Positions with opening posts and 1D/7D/30D returns: <code>POST /v2/positions/query</code> with <code>include: [&quot;opening_sources&quot;]</code>. Live marks: <code>GET /v2/positions/open</code>. Exits: <code>GET /v2/events?types=close</code>. Posts: <code>GET /v2/messages</code>. Symbols: <code>GET /v2/assets</code>.</p>
            <p>Read live from api.centaur.io and cached for up to 15 minutes. Loaded {d.loadedAt.slice(0, 16).replace("T", " ")} UTC.</p>
          </div>
        </details>
      </section>
    </>
  );
}
