import Link from "next/link";
import { CAUSE_LABEL, plain, VERDICT_LABEL, type Case } from "@/lib/autopsy";
import { day, dur, price, spct } from "@/lib/format";

const tone = (c: Case) => (c.verdict === "held" || c.verdict === "breathing" ? "alive" : c.verdict === "died" || c.verdict === "bleeding" ? "blood" : "");

export default function CaseList({ cases, slug }: { cases: Case[]; slug: string }) {
  if (!cases.length) return <p className="empty" style={{ marginTop: 16 }}>No calls in this group.</p>;
  return (
    <ol className="timeline">
      {cases.map((c, i) => (
        <li key={c.id} className="rise" style={{ ["--i" as string]: Math.min(i, 8) }}>
          <Link href={"/t/" + slug + "/" + c.id} className="case" data-hot>
            <span className="when mono">{day(c.openedAt)}</span>
            <span className="what">
              <b>{c.symbol}</b> <span className="muted">{c.side}</span>
              {c.openPost ? <span className="excerpt">&ldquo;{plain(c.openPost.text).slice(0, 120)}&rdquo;</span> : <span className="excerpt muted">no linked post</span>}
            </span>
            <span className="path mono hide-sm">
              {price(c.entry)} → {c.state === "closed" ? price(c.exit) : price(c.mark)}
              <span>{c.state === "closed" ? "held " + dur(c.heldMs ?? NaN) : "open " + dur(c.heldMs ?? NaN)}</span>
            </span>
            <span className={"res num " + tone(c)}>{spct(c.ret)}</span>
            <span className="tags2">
              <span className={"pill " + tone(c)}>{VERDICT_LABEL[c.verdict]}</span>
              {c.cause && c.cause !== "clean" && <span className="pill ghost">{CAUSE_LABEL[c.cause].name}</span>}
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
