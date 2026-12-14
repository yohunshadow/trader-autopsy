/**
 * Pure forensic logic: turns Centaur positions, close events and source posts into cases, verdicts and a report card.
 * No I/O here, so it is easy to test. Every number is derived from Centaur fields; nothing is invented.
 */
import type { Asset, FixedReturn, Message, OpenPosition, QueryRow, TradeEvent, TraderStats, Window } from "./centaur";

export type Post = { text: string; url: string | null; writtenAt: string; platform: string };

export type Verdict = "held" | "died" | "flat" | "breathing" | "bleeding" | "pending";
export type Cause = "clean" | "early" | "shaken" | "rode" | "wrong" | null;

export type Case = {
  id: number;
  symbol: string;
  assetName: string;
  logo: string | null;
  side: "long" | "short";
  state: "open" | "closed";
  openedAt: string;
  closedAt: string | null;
  entry: number | null;
  exit: number | null;
  mark: number | null;
  quote: string | null;
  /** directional return as a fraction: realized for closed calls, live mark-to-market for open ones */
  ret: number | null;
  fixed: Record<Window, { r: number | null; status: string }>;
  openPost: Post | null;
  closePost: Post | null;
  assumed: boolean;
  verdict: Verdict;
  cause: Cause;
  heldMs: number | null;
};

export const VERDICT_LABEL: Record<Verdict, string> = {
  held: "held up",
  died: "died",
  flat: "flatlined",
  breathing: "still breathing",
  bleeding: "still bleeding",
  pending: "no price yet",
};

export const CAUSE_LABEL: Record<Exclude<Cause, null>, { name: string; line: string }> = {
  clean: { name: "clean kill", line: "Called it, took it, and the market didn't run much further." },
  early: { name: "left money on the table", line: "Closed in profit, but the 30-day mark from the call was much higher." },
  shaken: { name: "shaken out", line: "Closed at a loss, yet 30 days after the call the trade was green. Right idea, bad exit." },
  rode: { name: "rode it down", line: "Closed worse than the 7-day mark. The loss was visible a week in and kept growing." },
  wrong: { name: "wrong call", line: "Closed at a loss and the market never came back inside 30 days." },
};

/** 2% either way counts as a result; inside that band the call flatlined. */
export const BAND = 0.02;

const W: Window[] = ["1D", "7D", "30D"];

function fixedMap(f: FixedReturn[] | undefined) {
  const m = { "1D": { r: null, status: "missing" }, "7D": { r: null, status: "missing" }, "30D": { r: null, status: "missing" } } as Case["fixed"];
  for (const x of f ?? []) m[x.window] = { r: x.returnPercentage == null ? null : x.returnPercentage / 100, status: x.status };
  return m;
}

export function toPost(m: Message | undefined): Post | null {
  const p = m?.source?.preview;
  if (!p || !p.text) return null;
  return { text: p.text, url: p.url, writtenAt: p.writtenAt, platform: m!.source.platform };
}

export function judge(c: Pick<Case, "state" | "ret" | "fixed">): { verdict: Verdict; cause: Cause } {
  if (c.ret == null) return { verdict: "pending", cause: null };
  if (c.state === "open") return { verdict: c.ret >= 0 ? "breathing" : "bleeding", cause: null };
  const verdict: Verdict = c.ret >= BAND ? "held" : c.ret <= -BAND ? "died" : "flat";
  const d30 = c.fixed["30D"].r, d7 = c.fixed["7D"].r;
  let cause: Cause = null;
  if (c.ret > 0) cause = d30 != null && d30 - c.ret >= 0.05 ? "early" : "clean";
  else if (c.ret < 0) {
    if (d30 != null && d30 > 0) cause = "shaken";
    else if (d7 != null && c.ret < d7 - 0.01) cause = "rode";
    else cause = "wrong";
  }
  return { verdict, cause };
}

export function buildCases(input: {
  rows: QueryRow[];
  open: OpenPosition[];
  closes: TradeEvent[];
  messages: Message[];
  assets: Asset[];
}): Case[] {
  const assets = new Map(input.assets.map((a) => [a.id, a]));
  const msgs = new Map(input.messages.map((m) => [m.id, m]));
  const open = new Map(input.open.map((p) => [p.id, p]));
  const closeBy = new Map<number, TradeEvent>();
  for (const e of input.closes) {
    if (e.positionId == null) continue;
    const prev = closeBy.get(e.positionId);
    if (!prev || Date.parse(e.timeOfEvent) > Date.parse(prev.timeOfEvent)) closeBy.set(e.positionId, e);
  }
  // Open positions older than the history window still matter: they are the current book.
  const rows: QueryRow[] = [...input.rows];
  const seen = new Set(rows.map((r) => r.positionId));
  for (const p of input.open) {
    if (seen.has(p.id)) continue;
    rows.push({ positionId: p.id, traderId: p.traderId, assetId: p.assetId, direction: p.direction, state: "open", openedAt: p.openAt, closedAt: null, openPrice: p.openPrice, quoteSymbol: p.quoteSymbol, fixedReturns: [], openingEvidence: null });
  }
  return rows
    .map((r): Case => {
      const a = assets.get(r.assetId);
      const dir = r.direction === "long" ? 1 : -1;
      const ce = closeBy.get(r.positionId);
      const op = open.get(r.positionId);
      const entry = r.openPrice ?? op?.openPrice ?? null;
      const exit = r.state === "closed" ? ce?.price ?? null : null;
      let ret: number | null = null;
      if (r.state === "closed" && entry && exit) ret = dir * (exit / entry - 1);
      if (r.state === "open" && op?.currentReturnPercentage != null) ret = op.currentReturnPercentage / 100;
      const fixed = fixedMap(r.fixedReturns);
      const closedAt = r.closedAt ?? ce?.timeOfEvent ?? null;
      const base = { state: r.state, ret, fixed };
      const { verdict, cause } = judge(base);
      return {
        id: r.positionId,
        symbol: a?.symbol ?? "#" + r.assetId,
        assetName: a?.name ?? "asset " + r.assetId,
        logo: a?.logoUrl ?? null,
        side: r.direction,
        state: r.state,
        openedAt: r.openedAt,
        closedAt,
        entry,
        exit,
        mark: op?.currentPrice ?? null,
        quote: r.quoteSymbol,
        ret,
        fixed,
        openPost: toPost(r.openingEvidence?.messageId ? msgs.get(r.openingEvidence.messageId) : undefined),
        closePost: toPost(ce?.messageId ? msgs.get(ce.messageId) : undefined),
        assumed: Boolean(r.openingEvidence?.assumed),
        verdict,
        cause,
        heldMs: closedAt ? Date.parse(closedAt) - Date.parse(r.openedAt) : Date.now() - Date.parse(r.openedAt),
      };
    })
    .sort((x, y) => Date.parse(y.openedAt) - Date.parse(x.openedAt));
}

export type Grade = "A" | "B" | "C" | "D" | "F" | "?";

export type Report = {
  calls: number;
  closed: number;
  open: number;
  held: number;
  died: number;
  flat: number;
  hitRate: number | null;
  medianClosed: number | null;
  medianOpen: number | null;
  best: Case | null;
  worst: Case | null;
  medianHeldMs: number | null;
  causes: Record<Exclude<Cause, null>, number>;
  grade: Grade;
  gradeWhy: string;
  winRate30: number | null;
  avg30: number | null;
  median30: number | null;
  sample30: number;
  bias: string | null;
};

export function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/**
 * Grade uses Centaur's own 30D time-based performance (win rate and average return over the trader's scored positions),
 * so it covers more history than the 90-day case list.
 */
export function grade(winRate: number | null, avg: number | null, n: number): { grade: Grade; why: string } {
  if (winRate == null || avg == null || n < 5) return { grade: "?", why: "Fewer than 5 scored positions, so no grade." };
  const w = winRate / 100, r = avg / 100;
  let g: Grade = "F";
  if (w >= 0.6 && r >= 0.03) g = "A";
  else if (w >= 0.55 && r > 0.01) g = "B";
  else if (w >= 0.5 && r > 0) g = "C";
  else if (w >= 0.42 || r > 0) g = "D";
  return { grade: g, why: `${winRate.toFixed(0)}% of ${n} scored calls were green 30 days later, averaging ${r >= 0 ? "+" : ""}${avg.toFixed(1)}%.` };
}

export function buildReport(cases: Case[], stats: TraderStats | null): Report {
  const closed = cases.filter((c) => c.state === "closed" && c.ret != null);
  const openC = cases.filter((c) => c.state === "open" && c.ret != null);
  const causes = { clean: 0, early: 0, shaken: 0, rode: 0, wrong: 0 };
  for (const c of closed) if (c.cause) causes[c.cause]++;
  const p30 = stats?.summary.timeBasedPerformances["30D"];
  const g = grade(p30?.winRatePercentage ?? null, p30?.averageReturnPercentage ?? null, p30?.positionsCount ?? 0);
  const byRet = [...closed].sort((a, b) => b.ret! - a.ret!);
  const bias = stats?.summary.directionBias;
  return {
    calls: cases.length,
    closed: closed.length,
    open: openC.length,
    held: closed.filter((c) => c.verdict === "held").length,
    died: closed.filter((c) => c.verdict === "died").length,
    flat: closed.filter((c) => c.verdict === "flat").length,
    hitRate: closed.length ? closed.filter((c) => c.ret! > 0).length / closed.length : null,
    medianClosed: median(closed.map((c) => c.ret!)),
    medianOpen: median(openC.map((c) => c.ret!)),
    best: byRet[0] ?? null,
    worst: byRet[byRet.length - 1] ?? null,
    medianHeldMs: median(closed.map((c) => c.heldMs ?? 0).filter((x) => x > 0)),
    causes,
    grade: g.grade,
    gradeWhy: g.why,
    winRate30: p30?.winRatePercentage ?? null,
    avg30: p30?.averageReturnPercentage ?? null,
    median30: p30?.medianReturnPercentage ?? null,
    sample30: p30?.positionsCount ?? 0,
    bias: bias ? `${bias.longPercentage.toFixed(0)}% long, ${bias.shortPercentage.toFixed(0)}% short` : null,
  };
}

/** Points for the call's life chart: directional return (fraction) against time since the call. */
export function lifePoints(c: Case, now = Date.now()) {
  const t0 = Date.parse(c.openedAt);
  const pts: { t: number; r: number; label: string; kind: "entry" | "window" | "exit" | "now" }[] = [{ t: t0, r: 0, label: "the call", kind: "entry" }];
  const span: Record<Window, number> = { "1D": 86400e3, "7D": 7 * 86400e3, "30D": 30 * 86400e3 };
  for (const w of W) {
    const f = c.fixed[w];
    if (f.r != null && t0 + span[w] <= now) pts.push({ t: t0 + span[w], r: f.r, label: w.toLowerCase() + " mark", kind: "window" });
  }
  if (c.state === "closed" && c.closedAt && c.ret != null) pts.push({ t: Date.parse(c.closedAt), r: c.ret, label: "exit", kind: "exit" });
  if (c.state === "open" && c.ret != null) pts.push({ t: now, r: c.ret, label: "now", kind: "now" });
  return pts.sort((a, b) => a.t - b.t);
}

/** Strip the small HTML subset Centaur stores (Telegram) and decode entities, so posts render as plain text. */
export function plain(s: string) {
  return s
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/https:\/\/t\.co\/\w+/g, "")
    .trim();
}
