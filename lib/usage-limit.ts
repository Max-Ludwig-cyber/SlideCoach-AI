import type { SupabaseClient } from "@supabase/supabase-js";

export type ClaimResult = "ok" | "user_limit" | "total_limit";

export function readLimit(value: string | undefined, fallback: number) {
  return value && /^\d{1,6}$/.test(value.trim()) ? Number(value) : fallback;
}

/** Zaehlt eine Analyse. Wirft bei jedem Fehler, damit ohne Zaehlung nie eine KI-Anfrage startet. */
export async function claimAnalysis(supabase: SupabaseClient, userId: string): Promise<ClaimResult> {
  const { data, error } = await supabase.rpc("claim_analysis", {
    p_user_id: userId,
    p_user_limit: readLimit(process.env.ANALYSES_PER_USER_PER_DAY, 5),
    p_total_limit: readLimit(process.env.ANALYSES_TOTAL_PER_DAY, 50)
  });

  if (error) {
    throw new Error(`claim_analysis: ${error.message}`);
  }

  if (data !== "ok" && data !== "user_limit" && data !== "total_limit") {
    throw new Error("claim_analysis: unerwartete Antwort");
  }

  return data;
}
