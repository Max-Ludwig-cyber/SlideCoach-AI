import { analyzePresentationWithOpenAI } from "@/lib/openai-analysis";
import { createMockAnalysis, jsonError, normalizeAnalysis } from "@/lib/analysis";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  const formData = await request.formData();
  const file = formData.get("presentation");

  if (!(file instanceof File)) {
    return jsonError("Bitte lade eine PDF- oder PPTX-Datei hoch.");
  }

  const allowedTypes = [
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation"
  ];

  if (!allowedTypes.includes(file.type)) {
    return jsonError("Unterstuetzt werden aktuell PDF und PPTX.");
  }

  let analysis = createMockAnalysis(file.name);
  let mode: "openai" | "demo" = "demo";

  if (process.env.OPENAI_API_KEY) {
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

  const authHeader = request.headers.get("authorization");
  const accessToken = authHeader?.startsWith("Bearer ") ? authHeader.slice("Bearer ".length) : null;

  if (accessToken) {
    await saveAnalysisForUser(accessToken, file, analysis).catch((error) => {
      console.error("Supabase save failed", error);
    });
  }

  return Response.json({ ...analysis, mode });
}

async function saveAnalysisForUser(
  accessToken: string,
  file: File,
  analysis: ReturnType<typeof createMockAnalysis>
) {
  const supabase = createSupabaseAdminClient();

  if (!supabase) {
    return;
  }

  const {
    data: { user },
    error: userError
  } = await supabase.auth.getUser(accessToken);

  if (userError || !user) {
    return;
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const storagePath = `${user.id}/${Date.now()}-${safeName}`;

  await supabase.storage.from("presentations").upload(storagePath, file, {
    contentType: file.type,
    upsert: false
  });

  const { data: project } = await supabase
    .from("projects")
    .insert({
      user_id: user.id,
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
    user_id: user.id,
    result: analysis
  });
}
