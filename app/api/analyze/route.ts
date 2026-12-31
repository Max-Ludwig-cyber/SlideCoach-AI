import type { SupabaseClient } from "@supabase/supabase-js";
import { analyzePresentationWithOpenAI } from "@/lib/openai-analysis";
import { createMockAnalysis, jsonError, normalizeAnalysis } from "@/lib/analysis";
import {
  cleanFileName,
  detectPresentationType,
  FILE_TOO_LARGE_MESSAGE,
  MAX_FILE_BYTES,
  MAX_REQUEST_BYTES
} from "@/lib/presentation-file";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { claimAnalysis } from "@/lib/usage-limit";

export const runtime = "nodejs";
export const maxDuration = 60;

const UNAVAILABLE_MESSAGE = "Die Analyse ist gerade nicht verfuegbar. Bitte versuche es spaeter erneut.";

export async function POST(request: Request) {
  // Ohne KI-Schluessel entstehen keine Kosten, deshalb braucht der Demo-Modus keine Anmeldung.
  const useOpenAI = Boolean(process.env.OPENAI_API_KEY);
  const supabase = createSupabaseAdminClient();

  if (useOpenAI && !supabase) {
    console.error("KI-Analyse gesperrt: Supabase ist nicht konfiguriert.");
    return jsonError(UNAVAILABLE_MESSAGE, 503);
  }

  const user = supabase ? await getUser(supabase, request) : null;

  if (useOpenAI && !user) {
    return jsonError("Bitte melde dich zuerst mit Google an.", 401);
  }

  const contentLength = Number(request.headers.get("content-length"));

  if (!contentLength) {
    return jsonError("Die Groesse der Anfrage fehlt.", 411);
  }

  if (contentLength > MAX_REQUEST_BYTES) {
    return jsonError(FILE_TOO_LARGE_MESSAGE, 413);
  }

  const formData = await request.formData().catch(() => null);
  const upload = formData?.get("presentation");

  if (!(upload instanceof File)) {
    return jsonError("Bitte lade eine PDF- oder PPTX-Datei hoch.");
  }

  if (upload.size > MAX_FILE_BYTES) {
    return jsonError(FILE_TOO_LARGE_MESSAGE, 413);
  }

  const bytes = new Uint8Array(await upload.arrayBuffer());
  const type = detectPresentationType(bytes);

  if (!type) {
    return jsonError("Die Datei ist keine gueltige PDF- oder PPTX-Datei.");
  }

  const file = new File([bytes], cleanFileName(upload.name, type.extension), { type: type.mimeType });

  let analysis = createMockAnalysis(file.name);
  let mode: "openai" | "demo" = "demo";

  if (useOpenAI && supabase && user) {
    try {
      const claim = await claimAnalysis(supabase, user.id);

      if (claim === "user_limit") {
        return jsonError("Du hast dein Tageslimit erreicht. Morgen kannst du weitere Analysen starten.", 429);
      }

      if (claim === "total_limit") {
        return jsonError("Heute sind alle verfuegbaren Analysen verbraucht. Bitte versuche es morgen wieder.", 429);
      }
    } catch (error) {
      console.error("Usage limit check failed", error);
      return jsonError(UNAVAILABLE_MESSAGE, 503);
    }

    try {
      const aiResult = await analyzePresentationWithOpenAI(file);
      analysis = normalizeAnalysis(aiResult, file.name);
      mode = "openai";
    } catch (error) {
      console.error("OpenAI analysis failed", error);
      return jsonError(
        "Die OpenAI-Analyse konnte noch nicht abgeschlossen werden. Bitte pruefe API-Key, Modellzugriff und Dateiformat.",
        502
      );
    }
  }

  if (supabase && user) {
    await saveAnalysisForUser(supabase, user.id, file, analysis).catch((error) => {
      console.error("Supabase save failed", error);
    });
  }

  return Response.json({ ...analysis, mode });
}

async function getUser(supabase: SupabaseClient, request: Request) {
  const authHeader = request.headers.get("authorization");

  if (!authHeader?.startsWith("Bearer ")) {
    return null;
  }

  const { data, error } = await supabase.auth.getUser(authHeader.slice("Bearer ".length));
  return error ? null : data.user;
}

async function saveAnalysisForUser(
  supabase: SupabaseClient,
  userId: string,
  file: File,
  analysis: ReturnType<typeof createMockAnalysis>
) {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const storagePath = `${userId}/${Date.now()}-${safeName}`;

  await supabase.storage.from("presentations").upload(storagePath, file, {
    contentType: file.type,
    upsert: false
  });

  const { data: project } = await supabase
    .from("projects")
    .insert({
      user_id: userId,
      title: file.name,
      file_name: file.name,
      file_path: storagePath
    })
    .select("id")
    .single();

  if (!project) {
    return;
  }

  await supabase.from("analyses").insert({
    project_id: project.id,
    user_id: userId,
    result: analysis
  });
}
