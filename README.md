# Trader Autopsy

**Live: https://trader-autopsy.vercel.app** · [Demo trader: Peter Brandt](https://trader-autopsy.vercel.app/t/peter-brandt)

**They posted the call. Did it survive?**

Trader Autopsy is a forensic report for public trade calls, built on the [Centaur](https://www.centaur.io) API. Pick a famous trader (Peter Brandt, Serenity, Citrini, or anyone Centaur tracks) and you get:

- **A report card**: a grade from Centaur's 30-day performance stats, how many closed calls held up, the median result, and the open book.
- **Cause of death**: why the losing calls lost (shaken out, rode it down, or wrong call), judged against Centaur's 7-day and 30-day marks.
- **A forensic timeline**: every call in the window, with the post that made it, entry and exit or live mark, the result, and a verdict.
- **A call autopsy** for each position: the original post and exit post, a chart of the call's life (entry, 1D, 7D, 30D, exit or now), what $1,000 copied would be worth, and the math.
- **Toe tags**: share cards with OG images and a pre-written X post, for a trader or a single call.

Read-only. No wallet, no trading, no keys in the browser. Not financial advice.

## Run it in under 10 minutes

You need Node.js 20+ and a free Centaur API key.

1. Create an account at [app.centaur.io](https://app.centaur.io/signup), verify your email, and create a key under **Settings → API Keys**.
2. Install and configure:

   ```bash
   npm ci
   cp .env.example .env.local
   # put your key in .env.local: CENTAUR_API_KEY=...
   npm run dev
   ```

3. Open http://localhost:3000 and pick a trader, or go straight to http://localhost:3000/t/peter-brandt.

| Variable | Required | What it does |
| --- | --- | --- |
| `CENTAUR_API_KEY` | yes | Sent as the `x-api-key` header. Server-side only: never prefix it with `NEXT_PUBLIC_`. If this is unset, `CENTAUR_KEY` is read instead. |
| `NEXT_PUBLIC_SITE_URL` | no | Public URL for share links and OG images. Defaults to the Vercel production URL. |
| `NEXT_PUBLIC_REPO_URL` | no | Where the Code button points. Hidden when unset. |

**Deploy to Vercel**: import the repo, add `CENTAUR_API_KEY` for Production (and Preview), deploy. The key must exist at build time too, because the home page is prerendered and then revalidated every few minutes.

## How Centaur data drives it

Everything on screen is a Centaur field or simple arithmetic on one. All calls are in [`src/lib/centaur.ts`](src/lib/centaur.ts), and the forensic rules are pure functions in [`src/lib/autopsy.ts`](src/lib/autopsy.ts).

| Screen | Centaur read |
| --- | --- |
| Trader search | `GET /v2/traders?search=` |
| Fresh calls (home) | `GET /v2/feed?kinds=trade`: newest posts that opened or closed a position |
| On the slab (home) | `GET /v2/signals/leaders-book` + `GET /v2/traders?traderIds=` |
| Grade, 30D win rate, bias | `GET /v2/traders/stats?traderIds=` |
| Every call with its source post and 1D/7D/30D marks | `POST /v2/positions/query` with `cohort.traderIds`, `state: "any"`, `include: ["opening_sources"]`, `fixedWindows` |
| Live mark for open calls (including ones older than the window) | `GET /v2/positions/open?traderIds=` |
| Exit price and exit post | `GET /v2/events?positionIds=&types=close` |
| Post text and links | `GET /v2/messages?ids=` |
| Symbols and logos | `GET /v2/assets?assetIds=` |

A trader page costs about 7 requests and is cached for up to 15 minutes, so the default 1,000 requests per hour goes a long way.

### The rules

- **Result** = side × (exit ÷ entry − 1). Closed calls use the latest closing event's price; open calls use Centaur's live `currentReturnPercentage`.
- **Verdict**: +2% or better is *held up*, −2% or worse is *died*, in between is *flatlined*. Open calls are *still breathing* or *still bleeding*.
- **Cause of death** for losing closed calls: *shaken out* if the 30D mark from the call is green; else *rode it down* if the exit is worse than the 7D mark; else *wrong call*. Winners that closed 5+ points below the 30D mark *left money on the table*.
- **Grade** from Centaur's 30D time-based performance: A = win rate ≥ 60% and average ≥ 3%; B = ≥ 55% and > 1%; C = ≥ 50% and > 0%; D = ≥ 42% or > 0%; F otherwise; no grade under 5 scored positions.

### Known limits

- A standard key reads a 90-day history window for positions and events (`context.time.applied` in the response). Older positions that are still open are included through `/v2/positions/open`.
- Centaur publishes prices and returns, not position sizes, so results are percentages, not dollar PnL. There are no liquidation or stop-loss fields.
- Some entries are flagged *assumed* by Centaur (inferred from the post). The case page says so.
- Post text is untrusted. It is rendered as plain text, with the small HTML subset Centaur stores stripped.

## Stack

Next.js 16 (App Router, Cache Components), React 19, no UI library. OG images use `next/og`. Visual language reused from the author's earlier project, Liquidation Autopsy.

## Project layout

```
src/lib/centaur.ts         Centaur REST client and response types (server only)
src/lib/autopsy.ts         cases, verdicts, causes, grade, chart points (pure)
src/lib/load.ts            builds a trader's dossier from the reads above
src/app/page.tsx           home: search, fresh calls, leaders' book, method
src/app/t/[slug]/          trader report card and timeline
src/app/t/[slug]/[id]/     single call autopsy
src/app/api/card/          OG share images
src/app/api/search/        trader search proxy (keeps the key server-side)
```
