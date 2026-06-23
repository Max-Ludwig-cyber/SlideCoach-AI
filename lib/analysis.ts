import { NextResponse } from "next/server";
import {
  type AnalysisResult,
  examQuestions,
  slideFeedback,
  sourceIssues,
  speakerCards,
  summaryScores
} from "@/lib/mock-data";

export function createMockAnalysis(fileName: string): AnalysisResult {
  return {
    id: "demo-analysis",
    fileName,
    createdAt: new Date().toISOString(),
    overallGrade: "2+",
    estimatedDuration: "5:45",
    summary:
      "Die Praesentation ist gut strukturiert und verstaendlich. Vor dem Vortrag sollten Quellen aktualisiert, ein Diagramm sauber beschriftet und der Schluss pointierter formuliert werden.",
    scores: summaryScores,
    slides: slideFeedback,
    sourceIssues,
    speakerCards,
    examQuestions
  };
}

export function normalizeAnalysis(value: unknown, fileName: string): AnalysisResult {
  const fallback = createMockAnalysis(fileName);

  if (!value || typeof value !== "object") {
    return fallback;
  }

  const data = value as Partial<AnalysisResult>;

  return {
    ...fallback,
    ...data,
    id: typeof data.id === "string" ? data.id : crypto.randomUUID(),
    fileName,
    createdAt: new Date().toISOString(),
    scores: Array.isArray(data.scores) ? data.scores : fallback.scores,
    slides: Array.isArray(data.slides) ? data.slides : fallback.slides,
    sourceIssues: Array.isArray(data.sourceIssues) ? data.sourceIssues : fallback.sourceIssues,
    speakerCards: Array.isArray(data.speakerCards) ? data.speakerCards : fallback.speakerCards,
    examQuestions: Array.isArray(data.examQuestions) ? data.examQuestions : fallback.examQuestions
  };
}

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}
