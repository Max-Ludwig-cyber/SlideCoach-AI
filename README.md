# SlideCoach AI

SlideCoach AI ist eine Web-App fuer die KI-gestuetzte Analyse und Verbesserung von Praesentationen. Nutzer laden PDF- oder PPTX-Dateien hoch und erhalten fachliches Feedback, Quellenpruefung, Sprecherkarten, Pruefungsfragen, Simulationstraining und konkrete Verbesserungsvorschlaege.

## Aktueller Stand

Dieser Stand ist eine erste nutzbare Next.js-Version mit:

- Upload-Oberflaeche fuer PDF und PPTX
- OpenAI-Analyse ueber `/api/analyze`
- Analyse-Dashboard mit Gesamtnote und Teilbewertungen
- Folienbezogene Bewertung
- Quellenpruefung mit OpenAI-Websuche, Fehler, Erklaerung, Korrektur und Quelle
- Sprecherkarten mit Modusauswahl
- Pruefungsmodus mit verdeckten Antworten
- Simulationsmodus fuer Lehrer, Professor, Pruefer und Publikum
- KI-Chat-Oberflaeche mit Kontext zur Praesentation
- Google-Login ueber Supabase Auth
- Speicherung von Projekten und Analysen in Supabase, wenn ein Nutzer angemeldet ist

Zahlungen und Abo-Modell sind aktuell bewusst nicht enthalten.

## Start

```bash
cp .env.example .env.local
pnpm install
pnpm dev
```

Danach ist die App normalerweise unter `http://localhost:3000` erreichbar.

## Umgebung

Trage diese Werte in `.env.local` ein:

- `OPENAI_API_KEY`
- `OPENAI_MODEL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `ANALYSES_PER_USER_PER_DAY` (Standard: 5)
- `ANALYSES_TOTAL_PER_DAY` (Standard: 50, gilt fuer alle Nutzer zusammen)

Ohne `OPENAI_API_KEY` laeuft die App weiter mit Demo-Daten. Ohne Supabase-Werte wird der Google-Login deaktiviert.

## Schutz vor fremden Kosten

Sobald `OPENAI_API_KEY` gesetzt ist, gilt:

- Nur angemeldete Nutzer koennen Analysen starten.
- Es gibt ein Tageslimit pro Nutzer und eines fuer alle zusammen. Auch fehlgeschlagene Analysen zaehlen, weil sie Kosten verursachen koennen.
- Dateien duerfen hoechstens 4 MB gross sein und muessen wirklich PDF oder PPTX sein.
- Fehlt Supabase oder das Tageslimit in der Datenbank, bleibt die KI gesperrt.

Setze zusaetzlich im OpenAI-Konto ein Ausgabenlimit.

## Supabase einrichten

1. Neues Supabase-Projekt erstellen.
2. In Supabase unter `SQL Editor` den Inhalt aus `supabase/schema.sql` ausfuehren.
3. Danach den Inhalt aus `supabase/nutzungslimit.sql` ausfuehren. Das ist auch bei einem bestehenden Projekt noetig.
4. Unter `Authentication` den Google Provider aktivieren.
5. Die Supabase Redirect URLs setzen:
   - lokal: `http://localhost:3000`
   - spaeter Vercel: `https://deine-vercel-domain.vercel.app`

## Vercel vorbereiten

Beim Deployment muessen dieselben Umgebungsvariablen in Vercel hinterlegt werden. Danach kann Vercel die App mit `pnpm build` bauen.
