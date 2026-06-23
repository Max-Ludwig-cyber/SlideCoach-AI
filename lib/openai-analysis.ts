import type { AnalysisResult } from "@/lib/mock-data";

const analysisSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    overallGrade: {
      type: "string",
      enum: ["1+", "1", "1-", "2+", "2", "2-", "3+", "3", "3-", "4+", "4", "4-", "5", "6"]
    },
    estimatedDuration: { type: "string" },
    summary: { type: "string" },
    scores: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          label: { type: "string" },
          value: { type: "number", minimum: 0, maximum: 10 },
          note: { type: "string" }
        },
        required: ["label", "value", "note"]
      }
    },
    slides: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          slide: { type: "number" },
          title: { type: "string" },
          grade: {
            type: "string",
            enum: ["1+", "1", "1-", "2+", "2", "2-", "3+", "3", "3-", "4+", "4", "4-", "5", "6"]
          },
          duration: { type: "string" },
          strengths: { type: "array", items: { type: "string" } },
          improvements: { type: "array", items: { type: "string" } }
        },
        required: ["slide", "title", "grade", "duration", "strengths", "improvements"]
      }
    },
    sourceIssues: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          slide: { type: "number" },
          claim: { type: "string" },
          explanation: { type: "string" },
          correction: { type: "string" },
          source: { type: "string" }
        },
        required: ["slide", "claim", "explanation", "correction", "source"]
      }
    },
    speakerCards: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          slide: { type: "number" },
          title: { type: "string" },
          time: { type: "string" },
          text: { type: "string" }
        },
        required: ["slide", "title", "time", "text"]
      }
    },
    examQuestions: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          type: { type: "string", enum: ["Multiple Choice", "Verstaendnis", "Transfer"] },
          question: { type: "string" },
          answers: { type: "array", items: { type: "string" } }
        },
        required: ["type", "question", "answers"]
      }
    }
  },
  required: [
    "overallGrade",
    "estimatedDuration",
    "summary",
    "scores",
    "slides",
    "sourceIssues",
    "speakerCards",
    "examQuestions"
  ]
};

export async function analyzePresentationWithOpenAI(file: File): Promise<Partial<AnalysisResult>> {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error("OPENAI_API_KEY fehlt.");
  }

  const fileId = await uploadFileToOpenAI(file, apiKey);
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-5.5",
      tools: [{ type: "web_search_preview" }],
      input: [
        {
          role: "system",
          content:
            "Du bist SlideCoach AI. Analysiere Praesentationen fuer Schuelerinnen, Schueler, Studierende und Vortragende. Antworte ausschliesslich mit JSON im geforderten Schema."
        },
        {
          role: "user",
          content: [
            {
              type: "input_text",
              text:
                "Analysiere diese Praesentation auf fachliche Richtigkeit, Quellenlage, Rechtschreibung, Grammatik, Verstaendlichkeit, Struktur, Layout, Bilder, Diagramme, Symbole und Farbgestaltung. Pruefe fachliche Aussagen mit aktuellen Internetquellen. Erstelle Sprecherkarten, Vortragsdauer und Pruefungsfragen."
            },
            {
              type: "input_file",
              file_id: fileId
            }
          ]
        }
      ],
      text: {
        format: {
          type: "json_schema",
          name: "slidecoach_analysis",
          strict: true,
          schema: analysisSchema
        }
      }
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText);
  }

  const payload = await response.json();
  const outputText = extractOutputText(payload);

  if (!outputText) {
    throw new Error("OpenAI hat keine auswertbare Analyse zurueckgegeben.");
  }

  return JSON.parse(outputText) as Partial<AnalysisResult>;
}

async function uploadFileToOpenAI(file: File, apiKey: string) {
  const formData = new FormData();
  formData.append("purpose", "assistants");
  formData.append("file", file, file.name);

  const response = await fetch("https://api.openai.com/v1/files", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`
    },
    body: formData
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText);
  }

  const payload = (await response.json()) as { id?: string };

  if (!payload.id) {
    throw new Error("OpenAI-Dateiupload ohne Datei-ID.");
  }

  return payload.id;
}

function extractOutputText(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const direct = (payload as { output_text?: unknown }).output_text;

  if (typeof direct === "string") {
    return direct;
  }

  const output = (payload as { output?: unknown }).output;

  if (!Array.isArray(output)) {
    return null;
  }

  for (const item of output) {
    if (!item || typeof item !== "object") {
      continue;
    }

    const content = (item as { content?: unknown }).content;

    if (!Array.isArray(content)) {
      continue;
    }

    for (const part of content) {
      if (!part || typeof part !== "object") {
        continue;
      }

      const text = (part as { text?: unknown }).text;

      if (typeof text === "string") {
        return text;
      }
    }
  }

  return null;
}
