"use client";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

type Hit = { id: number; name: string; slug: string | null; handle: string | null; avatarUrl: string | null; audience: number | null };

export default function TraderSearch() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [err, setErr] = useState("");
  const [typing, setTyping] = useState(false);
  const [pending, start] = useTransition();
  const t = useRef<number | undefined>(undefined);

  const lookup = (v: string) => {
    window.clearTimeout(t.current);
    if (v.trim().length < 2) { setHits([]); return; }
    t.current = window.setTimeout(async () => {
      try {
        const r = await fetch("/api/search?q=" + encodeURIComponent(v.trim()));
        const j = (await r.json()) as { results?: Hit[]; error?: string };
        setHits(j.results ?? []);
        setErr(j.error ?? (j.results && !j.results.length ? "No tracked trader by that name." : ""));
      } catch { setErr("Search is unavailable right now."); }
    }, 220);
  };

  const go = (h: Hit) => start(() => router.push("/t/" + (h.slug ?? h.id)));

  return (
    <form
      className="search"
      data-typing={typing}
      onSubmit={(e) => { e.preventDefault(); if (hits[0]) go(hits[0]); else if (q.trim().length >= 2) setErr("Pick a trader from the list."); }}
    >
      <label htmlFor="trader" className="sr">Trader name or X handle</label>
      <input
        id="trader"
        name="trader"
        autoComplete="off"
        spellCheck={false}
        placeholder="search a trader, e.g. brandt…"
        value={q}
        role="combobox"
        aria-expanded={hits.length > 0}
        aria-controls="trader-hits"
        onChange={(e) => {
          setQ(e.target.value);
          lookup(e.target.value);
          setTyping(true);
          setErr("");
          window.setTimeout(() => setTyping(false), 700);
        }}
      />
      <button className="halo primary" data-magnet type="submit" disabled={pending}>
        <span className="glow" aria-hidden="true" />
        {pending ? "Opening…" : "Run autopsy"}
      </button>
      {hits.length > 0 && (
        <ul className="hits" id="trader-hits" role="listbox">
          {hits.map((h) => (
            <li key={h.id}>
              <button type="button" role="option" aria-selected="false" onClick={() => go(h)}>
                {h.avatarUrl ? <img src={h.avatarUrl} alt="" width={28} height={28} /> : <span className="ph" />}
                <span className="nm">{h.name}</span>
                <span className="mono">{h.handle ? "@" + h.handle : ""}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {err && !hits.length && <p className="err" role="alert">{err}</p>}
    </form>
  );
}
