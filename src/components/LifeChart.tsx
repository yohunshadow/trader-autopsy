"use client";
import { useEffect, useRef, useState } from "react";

type P = { t: number; r: number; label: string; kind: "entry" | "window" | "exit" | "now" };
const W = 1000, H = 360, L = 52, R = 86, T = 28, B = 40;

/** The life of one call: directional return since the post, from Centaur's entry price, 1D/7D/30D marks, exit and live mark. */
export default function LifeChart({ pts }: { pts: P[] }) {
  const ref = useRef<SVGPathElement>(null);
  const [len, setLen] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  useEffect(() => { if (ref.current) setLen(ref.current.getTotalLength()); }, [pts]);
  if (pts.length < 2) return <p className="empty">Not enough priced points yet. The 1-day mark lands 24 hours after the call.</p>;
  const t0 = pts[0].t, t1 = pts[pts.length - 1].t;
  const rs = pts.map((p) => p.r);
  let lo = Math.min(0, ...rs), hi = Math.max(0, ...rs);
  const pad = (hi - lo) * 0.18 || 0.02;
  lo -= pad; hi += pad;
  // time axis is square-root scaled so the first day stays readable next to a 30-day mark
  const x = (t: number) => L + Math.sqrt((t - t0) / Math.max(1, t1 - t0)) * (W - L - R);
  const y = (r: number) => T + (1 - (r - lo) / (hi - lo)) * (H - T - B);
  const d = pts.map((p, i) => (i ? "L" : "M") + x(p.t).toFixed(1) + "," + y(p.r).toFixed(1)).join("");
  const last = pts[pts.length - 1];
  const up = last.r >= 0;
  return (
    <div className="life">
      <svg viewBox={"0 0 " + W + " " + H} role="img" aria-label={"Return since the call: " + pts.map((p) => p.label + " " + (p.r * 100).toFixed(1) + "%").join(", ")}>
        <defs>
          <linearGradient id="lf" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={up ? "var(--alive)" : "var(--blood)"} stopOpacity="0.28" />
            <stop offset="1" stopColor={up ? "var(--alive)" : "var(--blood)"} stopOpacity="0" />
          </linearGradient>
        </defs>
        <line x1={L} x2={W - R} y1={y(0)} y2={y(0)} className="zero" />
        <text x={W - R + 8} y={y(0) + 4} className="axis">entry</text>
        <path d={d + "L" + x(last.t).toFixed(1) + "," + y(0).toFixed(1) + "L" + x(t0).toFixed(1) + "," + y(0).toFixed(1) + "Z"} fill="url(#lf)" className="area" />
        <path ref={ref} d={d} className={"line " + (up ? "up" : "down")} style={len ? { strokeDasharray: len, strokeDashoffset: len } : undefined} />
        {pts.map((p, i) => (
          <g key={i} className={"pt " + p.kind} onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)} tabIndex={0} onFocus={() => setHover(i)} onBlur={() => setHover(null)} style={{ ["--d" as string]: 300 + i * 220 + "ms" }}>
            <circle cx={x(p.t)} cy={y(p.r)} r={p.kind === "exit" || p.kind === "now" ? 9 : 6} />
            <circle cx={x(p.t)} cy={y(p.r)} r={22} className="hit" />
            <text x={x(p.t)} y={y(p.r) + (p.r >= 0 ? -16 : 26)} textAnchor="middle" className="lbl">{p.label}</text>
          </g>
        ))}
      </svg>
      <div className="readout mono" aria-live="polite">
        {hover != null ? pts[hover].label + ": " + (pts[hover].r >= 0 ? "+" : "−") + Math.abs(pts[hover].r * 100).toFixed(2) + "% from entry" : "hover a point"}
      </div>
    </div>
  );
}
