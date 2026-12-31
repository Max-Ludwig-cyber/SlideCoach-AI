"use client";

import type { User } from "@supabase/supabase-js";
import {
  ArrowRight,
  BookOpenCheck,
  Bot,
  Check,
  ChevronDown,
  Clock3,
  FileText,
  GraduationCap,
  LogOut,
  MessageSquareText,
  Presentation,
  ShieldCheck,
  Sparkles,
  Upload
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { createMockAnalysis } from "@/lib/analysis";
import { FILE_TOO_LARGE_MESSAGE, MAX_FILE_BYTES } from "@/lib/presentation-file";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import type {
  AnalysisResult,
  ExamQuestion,
  Score,
  SlideFeedback,
  SourceIssue,
  SpeakerCard
} from "@/lib/mock-data";

type CardMode = "Fliesstext" | "Stichpunkte" | "Hybrid";
type SimulationRole = "Lehrer" | "Professor" | "Pruefer" | "Publikum";

const demoAnalysis = createMockAnalysis("Demo-Praesentation.pdf");

export default function Home() {
  const [analysis, setAnalysis] = useState<AnalysisResult & { mode?: "openai" | "demo" }>(demoAnalysis);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cardMode, setCardMode] = useState<CardMode>("Hybrid");
  const [role, setRole] = useState<SimulationRole>("Lehrer");
  const [openQuestion, setOpenQuestion] = useState(0);
  const [user, setUser] = useState<User | null>(null);

  const supabase = useMemo(() => createBrowserSupabaseClient(), []);
  const scoreAverage = Math.round(
    analysis.scores.reduce((sum, score) => sum + score.value, 0) / Math.max(analysis.scores.length, 1)
  );

  const simulationQuestion = useMemo(() => {
    const firstIssue = analysis.sourceIssues[0]?.claim;
    const questions: Record<SimulationRole, string> = {
      Lehrer: firstIssue
        ? `Welche Quelle stuetzt diese Aussage: "${firstIssue}"?`
        : "Welche Quelle stuetzt deine wichtigste Aussage?",
      Professor: "Welche Annahme liegt deiner Bewertung zugrunde?",
      Pruefer: "Wie wuerdest du deine Leitfrage in einem Satz beantworten?",
      Publikum: "Kannst du den wichtigsten Punkt einfacher erklaeren?"
    };

    return questions[role];
  }, [analysis.sourceIssues, role]);

  useEffect(() => {
    if (!supabase) {
      return;
    }

    supabase.auth.getUser().then(({ data }) => setUser(data.user));

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, [supabase]);

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setSelectedFile(file);
    setError(null);
  }

  async function handleAnalyze() {
    if (!selectedFile) {
      setError("Bitte waehle zuerst eine PDF- oder PPTX-Datei aus.");
      return;
    }

    if (selectedFile.size > MAX_FILE_BYTES) {
      setError(FILE_TOO_LARGE_MESSAGE);
      return;
    }

    setIsAnalyzing(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("presentation", selectedFile);

      const headers: HeadersInit = {};
      const session = supabase ? await supabase.auth.getSession() : null;
      const accessToken = session?.data.session?.access_token;

      if (accessToken) {
        headers.Authorization = `Bearer ${accessToken}`;
      }

      const response = await fetch("/api/analyze", {
        method: "POST",
        headers,
        body: formData
      });

      const payload = await response.json().catch(() => null);

      if (!response.ok || !payload) {
        throw new Error(payload?.error ?? "Die Analyse ist fehlgeschlagen.");
      }

      setAnalysis(payload);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Die Analyse ist fehlgeschlagen.");
    } finally {
      setIsAnalyzing(false);
    }
  }

  async function signInWithGoogle() {
    if (!supabase) {
      setError("Supabase ist noch nicht konfiguriert. Trage zuerst die Umgebungsvariablen ein.");
      return;
    }

    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin
      }
    });
  }

  async function signOut() {
    await supabase?.auth.signOut();
  }

  return (
    <main className="min-h-screen">
      <TopBar user={user} onSignIn={signInWithGoogle} onSignOut={signOut} />

      <section className="mx-auto grid w-full max-w-7xl gap-6 px-4 pb-8 pt-4 sm:px-6 lg:grid-cols-[360px_minmax(0,1fr)] lg:px-8">
        <aside className="space-y-4">
          <UploadPanel
            fileName={selectedFile?.name ?? analysis.fileName}
            isAnalyzing={isAnalyzing}
            onFileChange={handleFileChange}
            onAnalyze={handleAnalyze}
          />
          <AccountPanel user={user} isConfigured={Boolean(supabase)} onSignIn={signInWithGoogle} onSignOut={signOut} />
          <LaunchPanel />
        </aside>

        <div className="space-y-6">
          {error ? <ErrorPanel message={error} /> : null}
          <Overview analysis={analysis} isAnalyzing={isAnalyzing} scoreAverage={scoreAverage} />
          <ScoreGrid scores={analysis.scores} />
          <SlideReview slides={analysis.slides} />
          <SourceCheck issues={analysis.sourceIssues} />
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.05fr)_minmax(340px,0.95fr)]">
            <SpeakerCards cards={analysis.speakerCards} mode={cardMode} onModeChange={setCardMode} />
            <ExamMode
              questions={analysis.examQuestions}
              openQuestion={openQuestion}
              onToggleQuestion={setOpenQuestion}
            />
          </div>
          <div className="grid gap-6 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
            <Simulation role={role} question={simulationQuestion} onRoleChange={setRole} />
            <CoachChat analysis={analysis} />
          </div>
        </div>
      </section>
    </main>
  );
}

function TopBar({
  user,
  onSignIn,
  onSignOut
}: {
  user: User | null;
  onSignIn: () => void;
  onSignOut: () => void;
}) {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-paper/92 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-forest text-white">
            <Presentation size={21} aria-hidden />
          </div>
          <div>
            <p className="text-lg font-semibold leading-tight text-ink">SlideCoach AI</p>
            <p className="text-xs text-ink/60">Praesentation analysieren, verbessern, trainieren</p>
          </div>
        </div>
        <nav className="hidden items-center gap-2 text-sm text-ink/70 md:flex">
          <a className="px-3 py-2 hover:text-ink" href="#analyse">
            Analyse
          </a>
          <a className="px-3 py-2 hover:text-ink" href="#training">
            Training
          </a>
          <a className="px-3 py-2 hover:text-ink" href="#chat">
            Chat
          </a>
        </nav>
        <button
          className="flex items-center gap-2 rounded-md bg-forest px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-ink"
          onClick={user ? onSignOut : onSignIn}
        >
          {user ? "Abmelden" : "Mit Google anmelden"}
          {user ? <LogOut size={16} aria-hidden /> : <ArrowRight size={16} aria-hidden />}
        </button>
      </div>
    </header>
  );
}

function UploadPanel({
  fileName,
  isAnalyzing,
  onFileChange,
  onAnalyze
}: {
  fileName: string;
  isAnalyzing: boolean;
  onFileChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onAnalyze: () => void;
}) {
  return (
    <section className="rounded-lg border border-line bg-white p-5 shadow-panel">
      <div className="mb-4 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-normal text-ink">Neue Analyse</h1>
          <p className="mt-1 text-sm text-ink/62">PDF oder PPTX bis 4 MB hochladen und mit KI pruefen.</p>
        </div>
        <Upload className="text-coral" size={25} aria-hidden />
      </div>

      <label className="flex min-h-44 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-forest/35 bg-mint/55 px-4 text-center transition hover:border-forest hover:bg-mint">
        <FileText size={34} className="mb-3 text-forest" aria-hidden />
        <span className="break-all text-sm font-semibold text-ink">{fileName}</span>
        <span className="mt-2 text-xs text-ink/60">Datei auswaehlen</span>
        <input className="sr-only" type="file" accept=".pdf,.pptx" onChange={onFileChange} />
      </label>

      <button
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-md bg-forest px-4 py-3 text-sm font-semibold text-white transition hover:bg-ink disabled:cursor-not-allowed disabled:bg-ink/35"
        disabled={isAnalyzing}
        onClick={onAnalyze}
      >
        {isAnalyzing ? "Analyse laeuft..." : "Praesentation analysieren"}
        <Sparkles size={17} aria-hidden />
      </button>

      <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
        {["OpenAI", "Quellen", "Training"].map((item) => (
          <span key={item} className="rounded-md border border-line bg-paper px-2 py-2 text-ink/70">
            {item}
          </span>
        ))}
      </div>
    </section>
  );
}

function AccountPanel({
  user,
  isConfigured,
  onSignIn,
  onSignOut
}: {
  user: User | null;
  isConfigured: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}) {
  return (
    <section className="rounded-lg border border-line bg-white p-5">
      <div className="flex items-start gap-3">
        <ShieldCheck className="mt-0.5 text-sky" size={22} aria-hidden />
        <div>
          <h2 className="font-semibold text-ink">{user ? "Angemeldet" : "Benutzerkonto"}</h2>
          <p className="text-sm text-ink/62">
            {user
              ? user.email
              : isConfigured
                ? "Mit Google anmelden und Analysen speichern."
                : "Supabase-Werte fehlen noch in der Umgebung."}
          </p>
        </div>
      </div>
      <button
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-md border border-forest px-4 py-3 text-sm font-semibold text-forest transition hover:bg-mint"
        onClick={user ? onSignOut : onSignIn}
      >
        {user ? "Abmelden" : "Mit Google anmelden"}
        {user ? <LogOut size={16} aria-hidden /> : <ArrowRight size={16} aria-hidden />}
      </button>
    </section>
  );
}

function LaunchPanel() {
  return (
    <section className="rounded-lg border border-line bg-ink p-5 text-white">
      <div className="flex items-center gap-3">
        <Sparkles className="text-amber" size={22} aria-hidden />
        <h2 className="font-semibold">Aktueller Modus</h2>
      </div>
      <p className="mt-3 text-sm leading-6 text-white/70">
        Kein Abo-Modell. Die App ist fuer echten KI-Testbetrieb mit Login, Speicherung und spaeterem Vercel-Launch
        vorbereitet.
      </p>
    </section>
  );
}

function ErrorPanel({ message }: { message: string }) {
  return (
    <section className="rounded-lg border border-coral/35 bg-coral/10 p-4 text-sm text-ink">
      <p className="font-semibold">Hinweis</p>
      <p className="mt-1 text-ink/70">{message}</p>
    </section>
  );
}

function Overview({
  analysis,
  isAnalyzing,
  scoreAverage
}: {
  analysis: AnalysisResult & { mode?: "openai" | "demo" };
  isAnalyzing: boolean;
  scoreAverage: number;
}) {
  return (
    <section id="analyse" className="rounded-lg border border-line bg-white p-5 shadow-panel">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_230px]">
        <div>
          <p className="text-sm font-semibold text-coral">
            {isAnalyzing ? "Wird analysiert" : analysis.mode === "openai" ? "OpenAI-Analyse bereit" : "Demo bereit"}
          </p>
          <h2 className="mt-1 text-3xl font-semibold tracking-normal text-ink">{analysis.fileName}</h2>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-ink/68">{analysis.summary}</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <Metric icon={<GraduationCap size={18} />} label="Gesamtnote" value={analysis.overallGrade} />
            <Metric icon={<Clock3 size={18} />} label="Dauer" value={analysis.estimatedDuration} />
            <Metric icon={<BookOpenCheck size={18} />} label="Schnitt" value={`${scoreAverage}/10`} />
          </div>
        </div>
        <div className="rounded-lg border border-line bg-paper p-4">
          <p className="text-sm font-semibold text-ink">Naechste Schritte</p>
          <ul className="mt-3 space-y-3 text-sm text-ink/70">
            {analysis.slides.slice(0, 4).map((slide) => (
              <li key={`${slide.slide}-${slide.title}`} className="flex gap-2">
                <Check className="mt-0.5 shrink-0 text-forest" size={16} aria-hidden />
                <span>{slide.improvements[0] ?? `Folie ${slide.slide} pruefen`}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Metric({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-lg border border-line bg-paper p-4">
      <div className="flex items-center gap-2 text-ink/58">{icon}</div>
      <p className="mt-3 text-xs uppercase text-ink/48">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-ink">{value}</p>
    </div>
  );
}

function ScoreGrid({ scores }: { scores: Score[] }) {
  return (
    <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {scores.map((score) => (
        <article key={score.label} className="rounded-lg border border-line bg-white p-4">
          <div className="flex items-start justify-between gap-4">
            <h3 className="text-sm font-semibold text-ink">{score.label}</h3>
            <span className="rounded-md bg-mint px-2 py-1 text-sm font-semibold text-forest">
              {score.value}/10
            </span>
          </div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-line">
            <div className="h-full bg-forest" style={{ width: `${Math.max(0, Math.min(score.value, 10)) * 10}%` }} />
          </div>
          <p className="mt-3 text-sm leading-5 text-ink/65">{score.note}</p>
        </article>
      ))}
    </section>
  );
}

function SlideReview({ slides }: { slides: SlideFeedback[] }) {
  return (
    <section className="rounded-lg border border-line bg-white p-5">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-semibold text-ink">Folienbewertung</h2>
        <span className="rounded-md bg-paper px-3 py-2 text-sm text-ink/65">{slides.length} Folien</span>
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-line text-xs uppercase text-ink/48">
              <th className="py-3 pr-4">Folie</th>
              <th className="py-3 pr-4">Titel</th>
              <th className="py-3 pr-4">Note</th>
              <th className="py-3 pr-4">Dauer</th>
              <th className="py-3 pr-4">Verbesserung</th>
            </tr>
          </thead>
          <tbody>
            {slides.map((slide) => (
              <tr key={slide.slide} className="border-b border-line/80 last:border-0">
                <td className="py-4 pr-4 font-semibold text-ink">{slide.slide}</td>
                <td className="py-4 pr-4 text-ink">{slide.title}</td>
                <td className="py-4 pr-4">
                  <span className="rounded-md bg-mint px-2 py-1 font-semibold text-forest">{slide.grade}</span>
                </td>
                <td className="py-4 pr-4 text-ink/62">{slide.duration}</td>
                <td className="py-4 pr-4 text-ink/68">{slide.improvements[0]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function SourceCheck({ issues }: { issues: SourceIssue[] }) {
  return (
    <section className="rounded-lg border border-line bg-white p-5">
      <div className="flex items-center gap-3">
        <ShieldCheck className="text-coral" size={22} aria-hidden />
        <h2 className="text-xl font-semibold text-ink">Quellenpruefung</h2>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {issues.map((issue) => (
          <article key={`${issue.slide}-${issue.claim}`} className="rounded-lg border border-line bg-paper p-4">
            <p className="text-xs font-semibold uppercase text-coral">Folie {issue.slide}</p>
            <h3 className="mt-2 font-semibold text-ink">{issue.claim}</h3>
            <p className="mt-3 text-sm leading-6 text-ink/66">{issue.explanation}</p>
            <div className="mt-3 rounded-md bg-white p-3 text-sm text-ink/72">
              <p className="font-semibold text-forest">Korrektur</p>
              <p className="mt-1">{issue.correction}</p>
            </div>
            <p className="mt-3 break-words text-xs text-ink/55">Quelle: {issue.source}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function SpeakerCards({
  cards,
  mode,
  onModeChange
}: {
  cards: SpeakerCard[];
  mode: CardMode;
  onModeChange: (mode: CardMode) => void;
}) {
  return (
    <section id="training" className="rounded-lg border border-line bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-ink">Sprecherkarten</h2>
        <SegmentedControl
          options={["Fliesstext", "Stichpunkte", "Hybrid"]}
          value={mode}
          onChange={(value) => onModeChange(value as CardMode)}
        />
      </div>
      <div className="mt-4 space-y-3">
        {cards.map((card) => (
          <SpeakerCardPreview key={card.slide} card={card} mode={mode} />
        ))}
      </div>
      <button className="mt-4 flex w-full items-center justify-center gap-2 rounded-md border border-forest px-4 py-3 text-sm font-semibold text-forest transition hover:bg-mint">
        PDF exportieren
        <FileText size={16} aria-hidden />
      </button>
      <p className="mt-2 text-xs text-ink/52">DIN A5 quer, 2 Karten pro DIN A4 Seite</p>
    </section>
  );
}

function SpeakerCardPreview({ card, mode }: { card: SpeakerCard; mode: CardMode }) {
  const bulletText = card.text
    .split(".")
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 4);

  return (
    <article className="rounded-lg border border-line bg-paper p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase text-ink/48">Folie {card.slide}</p>
          <h3 className="mt-1 font-semibold text-ink">{card.title}</h3>
        </div>
        <span className="rounded-md bg-white px-2 py-1 text-sm text-ink/62">{card.time}</span>
      </div>
      {mode === "Stichpunkte" ? (
        <ul className="mt-3 space-y-2 text-sm text-ink/68">
          {bulletText.map((item) => (
            <li key={item} className="flex gap-2">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-forest" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm leading-6 text-ink/68">{card.text}</p>
      )}
    </article>
  );
}

function ExamMode({
  questions,
  openQuestion,
  onToggleQuestion
}: {
  questions: ExamQuestion[];
  openQuestion: number;
  onToggleQuestion: (index: number) => void;
}) {
  return (
    <section className="rounded-lg border border-line bg-white p-5">
      <h2 className="text-xl font-semibold text-ink">Pruefungsmodus</h2>
      <div className="mt-4 space-y-3">
        {questions.map((question, index) => (
          <QuestionCard
            key={question.question}
            question={question}
            isOpen={openQuestion === index}
            onClick={() => onToggleQuestion(openQuestion === index ? -1 : index)}
          />
        ))}
      </div>
    </section>
  );
}

function QuestionCard({
  question,
  isOpen,
  onClick
}: {
  question: ExamQuestion;
  isOpen: boolean;
  onClick: () => void;
}) {
  return (
    <article className="rounded-lg border border-line bg-paper">
      <button className="flex w-full items-start justify-between gap-4 px-4 py-4 text-left" onClick={onClick}>
        <span>
          <span className="text-xs font-semibold uppercase text-sky">{question.type}</span>
          <span className="mt-1 block font-semibold text-ink">{question.question}</span>
        </span>
        <ChevronDown className={`shrink-0 text-ink/55 transition ${isOpen ? "rotate-180" : ""}`} size={18} aria-hidden />
      </button>
      {isOpen ? (
        <div className="border-t border-line px-4 py-3">
          <div className="space-y-2">
            {question.answers.map((answer) => (
              <p key={answer} className="rounded-md bg-white px-3 py-2 text-sm text-ink/70">
                {answer}
              </p>
            ))}
          </div>
        </div>
      ) : null}
    </article>
  );
}

function Simulation({
  role,
  question,
  onRoleChange
}: {
  role: SimulationRole;
  question: string;
  onRoleChange: (role: SimulationRole) => void;
}) {
  return (
    <section className="rounded-lg border border-line bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-ink">Simulation</h2>
        <select
          className="rounded-md border border-line bg-paper px-3 py-2 text-sm text-ink"
          value={role}
          onChange={(event) => onRoleChange(event.target.value as SimulationRole)}
        >
          {["Lehrer", "Professor", "Pruefer", "Publikum"].map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </div>
      <div className="mt-4 rounded-lg border border-line bg-paper p-4">
        <div className="flex items-center gap-3">
          <Bot className="text-forest" size={22} aria-hidden />
          <p className="font-semibold text-ink">{role}</p>
        </div>
        <p className="mt-4 text-lg font-semibold leading-7 text-ink">{question}</p>
        <textarea
          className="mt-4 min-h-28 w-full resize-none rounded-md border border-line bg-white p-3 text-sm text-ink"
          placeholder="Antwort ueben..."
        />
      </div>
    </section>
  );
}

function CoachChat({ analysis }: { analysis: AnalysisResult }) {
  return (
    <section id="chat" className="rounded-lg border border-line bg-white p-5">
      <div className="flex items-center gap-3">
        <MessageSquareText className="text-sky" size={22} aria-hidden />
        <h2 className="text-xl font-semibold text-ink">KI-Chat</h2>
      </div>
      <div className="mt-4 space-y-3">
        <ChatBubble side="left" text="Ich habe Zugriff auf Praesentation, Analyse, Quellen, Karten und Fragen." />
        <ChatBubble side="right" text="Welche Aussagen sind fachlich schwach?" />
        <ChatBubble
          side="left"
          text={
            analysis.sourceIssues[0]
              ? `Besonders pruefen: ${analysis.sourceIssues[0].claim}`
              : "Die Analyse nennt aktuell keine kritischen Quellenpunkte."
          }
        />
      </div>
      <div className="mt-4 flex gap-2">
        <input
          className="min-w-0 flex-1 rounded-md border border-line bg-paper px-3 py-3 text-sm text-ink"
          placeholder="Frage zu Folie, Quelle oder Vortrag stellen"
        />
        <button className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-forest text-white transition hover:bg-ink">
          <ArrowRight size={18} aria-hidden />
        </button>
      </div>
    </section>
  );
}

function ChatBubble({ side, text }: { side: "left" | "right"; text: string }) {
  return (
    <p
      className={`max-w-[86%] rounded-lg px-4 py-3 text-sm leading-6 ${
        side === "right" ? "ml-auto bg-forest text-white" : "mr-auto border border-line bg-paper text-ink/70"
      }`}
    >
      {text}
    </p>
  );
}

function SegmentedControl({
  options,
  value,
  onChange
}: {
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="grid grid-cols-3 rounded-md border border-line bg-paper p-1 text-xs font-semibold">
      {options.map((option) => (
        <button
          key={option}
          className={`min-h-9 rounded px-2 transition ${
            value === option ? "bg-white text-forest shadow-sm" : "text-ink/58 hover:text-ink"
          }`}
          onClick={() => onChange(option)}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
