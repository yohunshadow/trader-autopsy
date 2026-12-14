import { searchTraders } from "@/lib/centaur";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 2 || q.length > 60) return Response.json({ results: [] });
  try {
    const r = await searchTraders(q);
    return Response.json({
      results: r.map((t) => ({ id: t.id, name: t.name, slug: t.slug, handle: t.source?.handle ?? null, avatarUrl: t.avatarUrl, audience: t.source?.audienceCount ?? null })),
    });
  } catch (e) {
    return Response.json({ results: [], error: (e as Error).message }, { status: 200 });
  }
}
