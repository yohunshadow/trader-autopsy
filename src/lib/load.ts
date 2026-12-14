import { buildCases, buildReport, type Case, type Report } from "./autopsy";
import { CentaurError, findTrader, getAssets, getCloseEvents, getMessages, getOpenPositions, getPositionBook, getTraderStats, type Trader, type TraderStats } from "./centaur";

export type Dossier = {
  trader: Trader;
  stats: TraderStats | null;
  cases: Case[];
  report: Report;
  window: { gte: string; lt: string } | null;
  loadedAt: string;
};

export async function loadDossier(ref: string): Promise<Dossier> {
  const trader = await findTrader(decodeURIComponent(ref));
  if (!trader) throw new CentaurError("Centaur doesn't track a trader with that name.", 404);
  const [stats, book, open] = await Promise.all([getTraderStats(trader.id), getPositionBook(trader.id), getOpenPositions(trader.id)]);
  const closedIds = book.rows.filter((r) => r.state === "closed").map((r) => r.positionId);
  const closes = closedIds.length ? await getCloseEvents(closedIds) : [];
  const msgIds = [...new Set([...book.rows.map((r) => r.openingEvidence?.messageId), ...closes.map((e) => e.messageId)].filter((x): x is string => Boolean(x)))];
  const assetIds = [...new Set([...book.rows.map((r) => r.assetId), ...open.map((p) => p.assetId)])];
  const [messages, assets] = await Promise.all([getMessages(msgIds).catch(() => []), getAssets(assetIds).catch(() => [])]);
  const cases = buildCases({ rows: book.rows, open, closes, messages, assets });
  return { trader, stats, cases, report: buildReport(cases, stats), window: book.context.time.applied, loadedAt: new Date().toISOString() };
}

export function handle(t: Trader) {
  return t.source?.handle ? "@" + t.source.handle : t.name;
}
