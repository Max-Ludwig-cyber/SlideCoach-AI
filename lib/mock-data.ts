export type Grade =
  | "1+"
  | "1"
  | "1-"
  | "2+"
  | "2"
  | "2-"
  | "3+"
  | "3"
  | "3-"
  | "4+"
  | "4"
  | "4-"
  | "5"
  | "6";

export type Score = {
  label: string;
  value: number;
  note: string;
};

export type SlideFeedback = {
  slide: number;
  title: string;
  grade: Grade;
  duration: string;
  strengths: string[];
  improvements: string[];
};

export type SourceIssue = {
  slide: number;
  claim: string;
  explanation: string;
  correction: string;
  source: string;
};

export type SpeakerCard = {
  slide: number;
  title: string;
  time: string;
  text: string;
};

export type ExamQuestion = {
  type: "Multiple Choice" | "Verstaendnis" | "Transfer";
  question: string;
  answers: string[];
};

export type AnalysisResult = {
  id: string;
  fileName: string;
  createdAt: string;
  overallGrade: Grade;
  estimatedDuration: string;
  summary: string;
  scores: Score[];
  slides: SlideFeedback[];
  sourceIssues: SourceIssue[];
  speakerCards: SpeakerCard[];
  examQuestions: ExamQuestion[];
};

export const summaryScores: Score[] = [
  {
    label: "Fachliche Richtigkeit",
    value: 8,
    note: "Die Kernaussagen sind belastbar, zwei Zahlen brauchen Quellen."
  },
  {
    label: "Quellenqualitaet",
    value: 6,
    note: "Wikipedia ist okay zum Einstieg, aber nicht als Hauptquelle."
  },
  {
    label: "Verstaendlichkeit",
    value: 9,
    note: "Die Sprache ist klar und gut fuer Klasse 9 geeignet."
  },
  {
    label: "Struktur",
    value: 8,
    note: "Der rote Faden ist sichtbar, der Schluss sollte staerker sein."
  },
  {
    label: "Layout & Design",
    value: 7,
    note: "Saubere Folien, aber zu viele Schriftgroessen."
  },
  {
    label: "Rechtschreibung",
    value: 9,
    note: "Nur kleine Zeichensetzungsfehler."
  },
  {
    label: "Visuelle Gestaltung",
    value: 7,
    note: "Gute Bildauswahl, Icons koennten konsistenter sein."
  },
  {
    label: "Bild- und Diagrammqualitaet",
    value: 6,
    note: "Ein Diagramm benoetigt Achsenbeschriftungen."
  },
  {
    label: "Praesentationsreife",
    value: 8,
    note: "Mit Sprecherkarten und Quellenupdate gut vortragsbereit."
  }
];

export const slideFeedback: SlideFeedback[] = [
  {
    slide: 1,
    title: "Einstieg und Leitfrage",
    grade: "1-",
    duration: "0:45",
    strengths: ["Starker Titel", "Leitfrage ist sofort erkennbar"],
    improvements: ["Untertitel kuerzen", "Name und Datum kleiner setzen"]
  },
  {
    slide: 2,
    title: "Grundlagen",
    grade: "2+",
    duration: "1:20",
    strengths: ["Gute Definition", "Passende Grafik"],
    improvements: ["Quelle direkt unter die Grafik", "Ein Beispiel hinzufuegen"]
  },
  {
    slide: 3,
    title: "Daten und Entwicklung",
    grade: "3+",
    duration: "1:35",
    strengths: ["Relevantes Diagramm", "Aktueller Bezug"],
    improvements: ["Achsen beschriften", "Zahl aus 2021 mit neuer Quelle ersetzen"]
  },
  {
    slide: 4,
    title: "Bewertung",
    grade: "2",
    duration: "1:10",
    strengths: ["Argumente sind nachvollziehbar", "Gute Gegenueberstellung"],
    improvements: ["Pro- und Contra-Punkte visuell staerker trennen"]
  },
  {
    slide: 5,
    title: "Fazit",
    grade: "2-",
    duration: "0:55",
    strengths: ["Klare Antwort auf die Leitfrage"],
    improvements: ["Letzten Satz praegnanter formulieren", "Eine offene Frage ergaenzen"]
  }
];

export const sourceIssues: SourceIssue[] = [
  {
    slide: 3,
    claim: "Die Nutzung ist seit 2021 nur leicht gestiegen.",
    explanation:
      "Die Aussage ist zu vage und nutzt eine veraltete Vergleichszahl. Fuer die Bewertung sollte ein aktueller Zeitraum genannt werden.",
    correction:
      "Formuliere: Die Nutzung ist seit 2021 weiter gestiegen; nenne die aktuellste veroeffentlichte Zahl mit Jahr.",
    source: "Aktuelle Statistik- oder Behoerdenquelle einfuegen"
  },
  {
    slide: 4,
    claim: "Alle Expertinnen und Experten bewerten die Entwicklung positiv.",
    explanation:
      "Diese Verallgemeinerung ist fachlich schwach, weil sie keine Gegenpositionen zulaesst.",
    correction:
      "Nutze eine vorsichtigere Formulierung: Viele Quellen sehen Vorteile, weisen aber auch auf Risiken hin.",
    source: "Fachartikel oder Institution mit Pro- und Contra-Bewertung einfuegen"
  }
];

export const speakerCards: SpeakerCard[] = [
  {
    slide: 1,
    title: "Einstieg und Leitfrage",
    time: "0:45",
    text:
      "Ich starte mit der Leitfrage der Praesentation. Sie hilft uns, die folgenden Fakten nicht nur zu sammeln, sondern am Ende auch zu bewerten."
  },
  {
    slide: 2,
    title: "Grundlagen",
    time: "1:20",
    text:
      "Auf dieser Folie erklaere ich die wichtigsten Begriffe. Besonders wichtig ist, dass die Definition knapp bleibt und direkt mit einem Beispiel verbunden wird."
  },
  {
    slide: 3,
    title: "Daten und Entwicklung",
    time: "1:35",
    text:
      "Hier zeige ich die Entwicklung anhand von Daten. Beim Vortrag sollte ich die Achsen erklaeren und die aktuellste Quelle nennen."
  }
];

export const examQuestions: ExamQuestion[] = [
  {
    type: "Multiple Choice",
    question: "Welche Aussage beschreibt die Leitfrage am besten?",
    answers: [
      "Sie verbindet Fakten mit einer Bewertung.",
      "Sie ersetzt die Quellenangaben.",
      "Sie gehoert nur auf die letzte Folie."
    ]
  },
  {
    type: "Verstaendnis",
    question: "Warum reicht ein Diagramm ohne Achsenbeschriftung nicht aus?",
    answers: [
      "Weil das Publikum die Daten sonst nicht eindeutig einordnen kann.",
      "Weil Diagramme grundsaetzlich nicht verwendet werden sollten."
    ]
  },
  {
    type: "Transfer",
    question: "Welche kritische Rueckfrage koennte nach Folie 4 kommen?",
    answers: [
      "Welche Gegenargumente sprechen gegen deine Bewertung?",
      "Warum hast du genau diese Quelle ausgewaehlt?"
    ]
  }
];
