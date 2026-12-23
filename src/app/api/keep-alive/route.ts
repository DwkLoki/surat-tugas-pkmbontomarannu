import { NextResponse } from "next/server";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

function jsonNoStore(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

async function pingDatabaseOnce(): Promise<{
  ok: boolean;
  count?: number | null;
  error?: string;
}> {
  if (!supabase) {
    return { ok: false, error: "Supabase client belum diinisialisasi" };
  }

  const { count, error } = await supabase
    .from("surat_tugas")
    .select("id, nomor_urut, tanggal_surat", { count: "exact" })
    .order("nomor_urut", { ascending: false })
    .limit(5);

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true, count };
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
    const isProductionEnv = process.env.VERCEL_ENV === "production";
    return jsonNoStore(
      {
        ok: !isProductionEnv,
        database: "not-configured",
        mode: "local-storage",
        timestamp,
      },
      isProductionEnv ? 503 : 200
    );
  }

  try {
    let result = await pingDatabaseOnce();

    // Retry 1 kali jika terjadi gangguan jaringan sesaat (cold start / fetch failed)
    if (!result.ok) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      result = await pingDatabaseOnce();
    }

    if (!result.ok) {
      return jsonNoStore(
        {
          ok: false,
          database: "error",
          error: result.error || "Unknown database error",
          timestamp,
        },
        500
      );
    }

    return jsonNoStore({
      ok: true,
      database: "connected",
      rowCount: result.count ?? 0,
      timestamp,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unknown error saat ping database";
    return jsonNoStore(
      {
        ok: false,
        database: "error",
        error: message,
        timestamp,
      },
      500
    );
  }
}
