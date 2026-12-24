import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { discoverTrendingNiches } from "@/lib/server/niche-trend-ai";
import { isCronAuthorized } from "@/lib/server/cron-auth";

export const maxDuration = 300;

export async function POST(request: NextRequest): Promise<NextResponse> {
  if (!isCronAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data: run } = await admin
    .from("niche_refresh_runs")
    .insert({ status: "running" })
    .select("id")
    .single();

  try {
    const niches = await discoverTrendingNiches();

    if (niches.length === 0) {
      throw new Error("No niches returned");
    }

    const { error } = await admin.from("niches").upsert(
      niches.map((n) => ({
        slug: n.slug,
        name: n.name,
        category: n.category,
        description: n.description,
        faceless: n.faceless,
        tags: n.tags,
        platform: n.platform,
        momentum_score: n.momentumScore,
        momentum_trend: n.momentumTrend,
        sample_videos: n.sampleVideos.map((v, i) => ({
          id: `${n.slug}-v${i + 1}`,
          thumbnailUrl: "",
          title: v.title,
          views: v.views,
        })),
        refreshed_at: new Date().toISOString(),
      })),
      { onConflict: "slug" }
    );

    if (error) throw new Error(error.message);

    if (run) {
      await admin
        .from("niche_refresh_runs")
        .update({ status: "success", finished_at: new Date().toISOString(), niches_upserted: niches.length })
        .eq("id", run.id);
    }

    return NextResponse.json({ ok: true, upserted: niches.length });
  } catch (error) {
    console.error("[niches/refresh] failed:", error);
    const message = error instanceof Error ? error.message : "Refresh failed";
    if (run) {
      await admin
        .from("niche_refresh_runs")
        .update({ status: "failed", finished_at: new Date().toISOString(), error_message: message })
        .eq("id", run.id);
    }
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

// Vercel Cron invokes scheduled routes with GET (see vercel.json); POST stays
// for manual runs with `Authorization: Bearer $CRON_SECRET`. This route used
// to export POST only, so every scheduled run was rejected with a 405.
export const GET = POST;
