import Link from "next/link";
import { getFeed, getLeadersBook, getTradersByIds } from "@/lib/centaur";
import { plain } from "@/lib/autopsy";
import { compact, spct, utc } from "@/lib/format";

/** Newest trade calls from the Centaur partner feed, each linking to the trader's case file. */
export async function FreshCalls() {
  let groups;
  try {
    groups = (await getFeed(18)).filter((g) => g.events.length && g.source.text);
  } catch (e) {
    return <p className="empty">The Centaur feed is unavailable right now ({(e as Error).message}).</p>;
  }
  return (
    <>
      <p className="method-lede" style={{ marginTop: 14 }}>Live from the Centaur feed: the newest posts that opened or closed a tracked position.</p>
      <div className="tags" style={{ marginTop: 28 }}>
        {groups.slice(0, 6).map((g, i) => {
          const e = g.events[0];
          return (
            <Link key={g.id} href={"/t/" + (g.trader.slug ?? g.trader.id) + (e.positionId ? "/" + e.positionId : "")} className="tag rise" style={{ ["--i" as string]: i }} data-hot>
              <div className="row">
                <span className="sym">{e.asset?.symbol ?? "#" + e.assetId} <span className="muted" style={{ fontSize: "1rem" }}>{e.type} {e.direction}</span></span>
                <span className="mono">{g.trader.name}</span>
              </div>
              <p className="excerpt">{plain(g.source.text ?? "").slice(0, 140)}</p>
              <div className="row mono"><span>{utc(g.writtenAt)}</span><span className="blood">open file</span></div>
            </Link>
          );
        })}
      </div>
    </>
  );
}

/** Leaders' Book roster (GET /v2/signals/leaders-book), names from the trader directory. */
export async function Slab() {
  let book, traders;
  try {
    book = await getLeadersBook();
    traders = await getTradersByIds(book.portfolios.map((p) => p.traderId));
  } catch (e) {
    return <p className="empty">The Leaders&rsquo; Book is unavailable right now ({(e as Error).message}).</p>;
  }
  const byId = new Map(traders.map((t) => [t.id, t]));
  return (
    <div className="roster" style={{ marginTop: 28 }}>
      {book.portfolios.map((p) => {
        const t = byId.get(p.traderId);
        if (!t) return null;
        return (
          <Link key={p.traderId} href={"/t/" + (t.slug ?? t.id)} className="slab-row" data-hot>
            <span className="rk num">{String(p.rank).padStart(2, "0")}</span>
            {t.avatarUrl ? <img src={t.avatarUrl} alt="" width={36} height={36} loading="lazy" /> : <span className="ph" />}
            <span className="nm">{t.name}<span className="mono">{t.source?.handle ? "@" + t.source.handle : t.source?.platform?.toLowerCase()} {t.source?.audienceCount ? compact(t.source.audienceCount) + " followers" : ""}</span></span>
            <span className={"num r " + ((p.medianReturnPercent ?? 0) >= 0 ? "alive" : "blood")}>{spct(p.medianReturnPercent == null ? null : p.medianReturnPercent / 100)}</span>
            <span className="mono hide-sm">{p.positions.length} open</span>
          </Link>
        );
      })}
    </div>
  );
}
