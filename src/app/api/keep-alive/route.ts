import { NextResponse } from "next/server";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

function jsonNoStore(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

/**
 * Endpoint ringan untuk menjaga koneksi database Supabase Free Tier tetap aktif
 * agar tidak terkena auto-pause setelah 7 hari tanpa aktivitas.
 */
export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  const expectedSecret = process.env.KEEP_ALIVE_SECRET?.trim();

  if (expectedSecret && authHeader !== `Bearer ${expectedSecret}`) {
    return jsonNoStore({ ok: false, error: "Unauthorized" }, 401);
  }

  const timestamp = new Date().toISOString();

  if (!isSupabaseConfigured || !supabase) {
    return jsonNoStore({
      ok: true,
      database: "not-configured",
      mode: "local-storage",
      timestamp,
    });
  }

  try {
    const { error } = await supabase
      .from("surat_tugas")
      .select("id")
      .limit(1);

    if (error) {
      return jsonNoStore(
        { ok: false, database: "error", error: error.message, timestamp },
        500
      );
    }

    return jsonNoStore({
      ok: true,
      database: "connected",
      timestamp,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unknown error saat ping database";
    return jsonNoStore(
      { ok: false, database: "error", error: message, timestamp },
      500
    );
  }
}
