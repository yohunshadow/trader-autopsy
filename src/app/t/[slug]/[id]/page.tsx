import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import type { Metadata } from "next";
import TopBar from "@/components/TopBar";
import Footer from "@/components/Footer";
import ToeTag from "@/components/ToeTag";
import LifeChart from "@/components/LifeChart";
import { CAUSE_LABEL, lifePoints, plain, VERDICT_LABEL, type Case, type Post } from "@/lib/autopsy";
import { loadDossier, handle } from "@/lib/load";
import { dur, price, spct, usd, utc } from "@/lib/format";
import { SITE_URL } from "@/lib/demo";

type Params = Promise<{ slug: string; id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug, id } = await params;
  const img = "/api/card/" + slug + "/" + id;
  return {
    title: "Call autopsy " + id + " — Trader Autopsy",
    openGraph: { images: [{ url: img, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", images: [img] },
  };
}

export default function CasePage({ params }: { params: Params }) {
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

function caseSentence(c: Case, name: string) {
  const r = c.ret;
  if (r == null) return "Centaur has no price for this call yet.";
  const d30 = c.fixed["30D"].r;
  if (c.state === "open") {
    return name + " is still in it: " + spct(r) + " since the call, " + dur(c.heldMs ?? NaN) + " in." + (d30 != null ? " The 30-day mark read " + spct(d30) + "." : "");
  }
  const lead = c.verdict === "held" ? "The call held up: " : c.verdict === "died" ? "The call died: " : "The call flatlined: ";
  let s = lead + spct(r) + " from entry to exit in " + dur(c.heldMs ?? NaN) + ".";
  if (c.cause === "shaken" && d30 != null) s += " Thirty days after the post it was " + spct(d30) + ". Right idea, bad exit.";
  else if (c.cause === "early" && d30 != null) s += " Thirty days after the post it was " + spct(d30) + ". Money left on the table.";
  else if (c.cause === "rode" && c.fixed["7D"].r != null) s += " A week in it was " + spct(c.fixed["7D"].r) + ", and it got worse before the exit.";
  else if (c.cause === "wrong" && d30 != null) s += " The 30-day mark was " + spct(d30) + ". The market never agreed.";
  return s;
}

function PostCard({ p, label }: { p: Post; label: string }) {
  return (
    <figure className="post">
      <figcaption className="mono">{label}, {utc(p.writtenAt)}, on {p.platform.toLowerCase()}</figcaption>
      <blockquote>{plain(p.text)}</blockquote>
      {p.url && <a className="halo small ghost" data-magnet href={p.url} target="_blank" rel="noreferrer"><span className="glow" aria-hidden="true" />Open the original post</a>}
    </figure>
  );
}

async function Body({ params }: { params: Params }) {
  const { slug, id } = await params;
  await io();
  let d;
  try {
    d = await loadDossier(slug);
  } catch (e) {
    return <div className="page-head"><h1>No file on that trader.</h1><p className="muted">{(e as Error).message}</p></div>;
  }
  const c = d.cases.find((x) => String(x.id) === id);
  const t = d.trader;
  const key = t.slug ?? String(t.id);
  if (!c) {
    return (
      <div className="page-head">
        <h1>That call isn&rsquo;t in the file.</h1>
        <p className="muted">It may be older than the API&rsquo;s history window.</p>
        <Link href={"/t/" + key} className="halo small crumb" data-magnet><span className="glow" aria-hidden="true" />Back to {t.name}</Link>
      </div>
    );
  }
  const tone = c.verdict === "held" || c.verdict === "breathing" ? "alive" : c.verdict === "died" || c.verdict === "bleeding" ? "blood" : "";
  const shareUrl = SITE_URL + "/t/" + key + "/" + c.id;
  const copied = c.ret == null ? null : 1000 * (1 + c.ret);
  const tweet = handle(t) + " called " + c.symbol + " " + c.side + ". Verdict: " + VERDICT_LABEL[c.verdict] + " (" + spct(c.ret) + ")" + (c.cause && c.cause !== "clean" ? ", " + CAUSE_LABEL[c.cause].name : "") + ". Autopsy built on @centaur_io data:";
  const idx = d.cases.indexOf(c);
  const prev = d.cases[idx + 1], next = d.cases[idx - 1];

  return (
    <>
      <div className="page-head">
        <Link href={"/t/" + key} className="halo small ghost crumb" data-magnet style={{ width: "fit-content" }}><span className="glow" aria-hidden="true" />Case file: {t.name}</Link>
        <span className="mono">call {c.id}, posted {utc(c.openedAt)}{c.assumed ? ", entry inferred by Centaur" : ""}</span>
        <h1 className="rise">{c.symbol} {c.side}, <span className={tone}>{VERDICT_LABEL[c.verdict]}</span></h1>
        <div className="stats rise" style={{ ["--i" as string]: 1 }}>
          <div className="stat"><b className={"num " + tone}>{spct(c.ret, 2)}</b><span>{c.state === "closed" ? "entry to exit" : "since the call"}</span></div>
          <div className="stat"><b className="num">{dur(c.heldMs ?? NaN)}</b><span>{c.state === "closed" ? "time held" : "time open"}</span></div>
          <div className="stat"><b className="num">{price(c.entry)}</b><span>entry {c.quote ?? ""}</span></div>
          <div className="stat"><b className="num">{c.state === "closed" ? price(c.exit) : price(c.mark)}</b><span>{c.state === "closed" ? "exit" : "live mark"}</span></div>
        </div>
        <p className="verdict rise" style={{ ["--i" as string]: 2 }}>{caseSentence(c, t.name)}</p>
      </div>

      <div className="layout2" style={{ paddingBottom: 24 }}>
        <div className="stack">
          <section className="panel">
            <h2 className="h2s">The life of the call</h2>
            <p className="muted" style={{ marginBottom: 12 }}>Return from the entry price, through Centaur&rsquo;s 1-day, 7-day and 30-day marks, to the {c.state === "closed" ? "exit" : "live mark"}.</p>
            <LifeChart pts={lifePoints(c)} />
          </section>
          <section className="panel">
            <h2 className="h2s">The evidence</h2>
            {c.openPost ? <PostCard p={c.openPost} label="The call" /> : <p className="empty">Centaur has no readable post for this opening.</p>}
            {c.closePost && <PostCard p={c.closePost} label="The exit" />}
          </section>
        </div>
        <aside className="stack">
          <section className="panel">
            <h2 className="h2s">Toe tag</h2>
            <ToeTag shareUrl={shareUrl} imageUrl={"/api/card/" + key + "/" + c.id} tweet={tweet}>
              <div style={{ paddingLeft: "6%" }}><div className="mono">trader autopsy / {handle(t)}</div></div>
              <div style={{ paddingLeft: "6%" }}>
                <div className="t1">{c.symbol} {c.side}, {VERDICT_LABEL[c.verdict]}</div>
                <div className="t2 num">{spct(c.ret)}</div>
              </div>
              <div style={{ paddingLeft: "6%" }} className="mono">{c.cause ? CAUSE_LABEL[c.cause].name : "open"}, {dur(c.heldMs ?? NaN)}</div>
            </ToeTag>
          </section>
          <section className="panel">
            <h2 className="h2s">If you had copied it</h2>
            <p className="big num">{copied == null ? "—" : usd(1000) + " → "}<span className={tone}>{copied == null ? "" : usd(copied)}</span></p>
            <p className="muted small">Same entry and {c.state === "closed" ? "exit" : "live mark"}, no leverage, before fees.</p>
            {c.cause && <p className="note" style={{ marginTop: 14 }}><b>{CAUSE_LABEL[c.cause].name}.</b> {CAUSE_LABEL[c.cause].line}</p>}
          </section>
        </aside>
      </div>

      <div className="cases" style={{ paddingBlock: 12 }}>
        {prev && <Link href={"/t/" + key + "/" + prev.id} className="halo small ghost" data-magnet><span className="glow" aria-hidden="true" />Earlier call: {prev.symbol} {prev.side}</Link>}
        {next && <Link href={"/t/" + key + "/" + next.id} className="halo small ghost" data-magnet><span className="glow" aria-hidden="true" />Later call: {next.symbol} {next.side}</Link>}
      </div>

      <section style={{ paddingBlock: 24 }}>
        <details className="method">
          <summary>Show the math for this call</summary>
          <div className="inner">
            <p>Entry <code>{price(c.entry)}</code> from the position&rsquo;s open price. {c.state === "closed" ? <>Exit <code>{price(c.exit)}</code> from the latest closing event.</> : <>Live mark <code>{price(c.mark)}</code> from <code>/v2/positions/open</code>.</>}</p>
            <p>Result = {c.side === "long" ? "+1" : "−1"} × ({c.state === "closed" ? "exit" : "mark"} ÷ entry − 1) = <code>{spct(c.ret, 2)}</code>. Verdict band ±2%.</p>
            <p>Time-based marks from the call (Centaur, directional): 1D <code>{spct(c.fixed["1D"].r, 2)}</code>, 7D <code>{spct(c.fixed["7D"].r, 2)}</code>, 30D <code>{spct(c.fixed["30D"].r, 2)}</code>.{c.fixed["30D"].status !== "ready" ? " 30D status: " + c.fixed["30D"].status.replace(/_/g, " ") + "." : ""}</p>
            <p>Data: <code>POST /v2/positions/query</code>, <code>GET /v2/events?positionIds={c.id}&amp;types=close</code>, <code>GET /v2/messages</code>.</p>
          </div>
        </details>
      </section>
    </>
  );
}
