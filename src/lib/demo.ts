export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
export const REPO_URL = process.env.NEXT_PUBLIC_REPO_URL ?? "";

/** Famous traders the challenge page names, shown first on the home page. Slugs come from GET /v2/traders. */
export const PINNED = [
  { slug: "peter-brandt", name: "Peter Brandt" },
  { slug: "serenity", name: "Serenity" },
  { slug: "citrini", name: "Citrini" },
];
