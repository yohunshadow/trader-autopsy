import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { loadDossier, handle } from "@/lib/load";
import { CAUSE_LABEL, VERDICT_LABEL } from "@/lib/autopsy";
import { dur, spct } from "@/lib/format";

const fontDir = join(process.cwd(), "src/app/api/card/fonts");

// palette mirrors the tokens in globals.css (ImageResponse cannot read CSS variables)
const C = { ink: "#0b0a0d", paper: "#f4efe9", blood: "#ef3b3f", blush: "#f5a3b4", alive: "#93e8ad", rim: "rgba(255,255,255,0.25)", paper70: "rgba(244,239,233,0.7)", paper88: "rgba(244,239,233,0.88)" };

export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const p = await ctx.params;
  const [display, mono] = await Promise.all([
    readFile(join(fontDir, "bricolage-grotesque-latin-800-normal.woff")),
    readFile(join(fontDir, "geist-mono-latin-400-normal.woff")),
  ]);
  let sub = "trader autopsy", title = "File not found", big = "—", line = "", good = false;
  try {
    const d = await loadDossier(p.slug);
    sub = "trader autopsy / " + handle(d.trader);
    const r = d.report;
    title = d.trader.name + ", grade " + r.grade;
    big = r.closed > 0 ? r.held + "/" + r.closed + " held" : r.open + " open";
    good = r.closed > 0 ? r.held / r.closed >= 0.5 : (r.medianOpen ?? 0) >= 0;
    line = (r.closed > 0 ? "Median closed result " + spct(r.medianClosed) : "No closed calls yet, open book median " + spct(r.medianOpen)) + ". " + (r.winRate30 != null ? r.winRate30.toFixed(0) + "% green 30 days after the call." : "");
  } catch {
    /* render the fallback card */
  }
  const accent = good ? C.alive : C.blood;
  const rows = Array.from({ length: 9 }, (_, r) => r);
  const cols = Array.from({ length: 86 }, (_, c) => c);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: C.ink, color: C.paper, position: "relative", fontFamily: "Mono" }}>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, display: "flex", flexDirection: "column" }}>
          {rows.map((r) => {
            const t = (r + 1) / rows.length;
            const d = 2 + t * 9;
            return (
              <div key={r} style={{ display: "flex", height: 14, alignItems: "center", justifyContent: "space-between", padding: "0 3px" }}>
                {cols.map((c) => (
                  <div key={c} style={{ width: d, height: d, borderRadius: d, background: t > 0.72 ? C.blush : C.blood, opacity: 0.25 + t * 0.75 }} />
                ))}
              </div>
            );
          })}
        </div>
        <div style={{ position: "absolute", left: 40, top: 230, width: 70, height: 70, borderRadius: 35, background: C.ink, border: "3px solid " + C.rim }} />
        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "48px 70px 150px 150px", width: "100%" }}>
          <div style={{ display: "flex", fontSize: 24, color: C.paper70 }}>{sub}</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontFamily: "Display", fontSize: 60, letterSpacing: -2.5, lineHeight: 1 }}>{title}</div>
            <div style={{ fontFamily: "Display", fontSize: 140, letterSpacing: -7, lineHeight: 0.95, color: accent }}>{big}</div>
          </div>
          <div style={{ display: "flex", fontSize: 26, color: C.paper88, maxWidth: 940 }}>{line} Data: Centaur.</div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "Display", data: display, weight: 800, style: "normal" },
        { name: "Mono", data: mono, weight: 400, style: "normal" },
      ],
      headers: { "cache-control": "public, max-age=300, s-maxage=900" },
    },
  );
}
