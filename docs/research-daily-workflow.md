# Research journal · ein Artikel pro Tag, zwei Agenten, Vier-Augen-Prinzip

Gilt für die Rubrik Neuroarchitektur (`/research/`). Paul hat entschieden: **jeden Tag erscheint ein Artikel**, **zwei Agenten kontrollieren sich gegenseitig**: ChatGPT (Codex) und Claude. Kein Artikel geht live, den nicht der jeweils andere Agent geprüft hat.

## Zeitplan (Europe/Berlin)

| Zeit | Wer | Was |
|---|---|---|
| 05:30 | **ChatGPT · Autor** | schreibt den Artikel des Tages, öffnet einen PR, merged **nicht** |
| 07:30 | **Claude · Prüfer und Verleger** | prüft den ChatGPT-PR gegen die Checkliste, korrigiert auf dem PR-Branch, schreibt den Befund als PR-Kommentar, merged → live |
| 07:30 (Ersatz) | **Claude · Autor** | gibt es bis dahin keinen ChatGPT-PR für heute, schreibt Claude den Artikel selbst als PR und bittet ChatGPT mit `@codex review` um die Prüfung |
| 14:40 | **Claude · Nachprüfung** | arbeitet die Befunde von ChatGPT ab und merged. Fehlt das ChatGPT-Review, prüft Claude in einem frischen Lauf unabhängig ein zweites Mal und vermerkt im Log „ChatGPT-Review fehlte“ |

Danach bekommt Paul eine Push-Nachricht: Nummer, Titel, Link, Studie in drei Sätzen, Prüfbefund, offene Punkte.

## Regeln für beide

1. **Genau ein Artikel pro Tag und pro PR.** Nummer = höchste vorhandene + 1, `published` = heutiges Datum. Mehrere Studien auf einmal sind nicht erlaubt; sie kommen an den folgenden Tagen als eigene PRs.
2. **Branch und PR:** `chatgpt/research-<nummer>-<slug>` bzw. `claude/research-<nummer>-<slug>`, Titel `feat(research): <nummer> <slug>`. Nur `research/`, `i18n/` und die von `scripts/research.py` und `scripts/i18n.py build` erzeugten Dateien in `dist/`. Sonst nichts.
3. **Der Autor merged nie selbst.** Gemerged wird nur nach dem Review des anderen Agenten.
4. **Vor dem Schreiben:** Liegt schon ein Artikel für heute auf `main` oder als offener PR vor, schreibt niemand einen zweiten.
5. **Bauen und testen:** `python3 scripts/research.py`, `python3 scripts/i18n.py build`, `python3 scripts/test-research.py` (muss OK sein), `node --check dist/app.js`.
6. **Dokumentieren:** neuer Eintrag in `research/source-audit.json` (doi, primary_url, access ehrlich, key_counts, review) und ein Abschnitt `## <Datum>` in `research/review-log.md` mit Studie, Wahl, Zugriff, verworfenen Kandidaten und offenen Punkten („NOT yet verified“).
7. **Uneinigkeit:** Der Prüfer schreibt den Befund mit Fundstelle in den PR. Bei Uneinigkeit über Inhalt entscheidet Paul; bis dahin geht der Artikel nicht live und der Ersatzablauf greift.

## Studienauswahl

- Begutachtete empirische Primärstudie (kein Review, keine Meta-Analyse, kein Preprint), bevorzugt ab 2019, nicht zurückgezogen.
- Bezug gebaute Umwelt ↔ Mensch eindeutig. Paul versteht Architektur als die gesamte gebaute Umwelt: Gebäude, Straßen, Städte, Räume, Licht, Material, Klang, auch Bildschirme und Telefone.
- Keine DOI doppelt, keine Studie, die einer vorhandenen fast gleicht.
- Themenrotation: ein Thema, das in den letzten fünf Artikeln nicht vorkam. Natur und Grün höchstens jeder fünfte Artikel. Pool: Tageslicht und zirkadianer Rhythmus, Kunstlicht, Lärm und Akustik, Raumhöhe und Proportion, Farbe, Material, Fenster und Ausblick, Grundriss, Wegfindung, Dichte und Enge, Wohnqualität, Schulen, Krankenhäuser, Arbeitswelten, Stadtform und Gehen, Straßengestaltung, Innenraumluft und Kognition, Hitze, gepflegte gegenüber vernachlässigter Umgebung, Kulturerbe, Architektur im VR-, EEG- oder fMRT-Experiment, Bildschirme und digitale Umgebungen, Einsamkeit und soziales Verhalten, Langzeitfolgen für Gehirnstruktur, Entwicklung, Epigenetik.
- Volltext frei lesbar (PMC, Europe PMC, Open Access, Autoren-PDF), damit jede Zahl prüfbar ist. Nur wenn nach fünf Kandidaten keiner frei ist: Abstract, dann nur Zahlen aus dem Abstract und `access` ehrlich „abstract only“.

## Prüf-Checkliste (für den Prüfer, egal wer schreibt)

- [ ] **Zitation** gegen DOI-Seite, PubMed oder Crossref: alle Autoren, Jahr, exakter Titel, Journal, Band, Artikelnummer oder Seiten.
- [ ] **Design** richtig benannt (RCT, Crossover, Kohorte, Querschnitt, VR-Experiment …), n gesamt und je Gruppe, Ausfälle, Population, Ort.
- [ ] **Jede Zahl** im Artikel steht wörtlich im Volltext. Keine gerundeten oder abgeleiteten Zahlen ohne Kennzeichnung.
- [ ] **Nullbefunde** genannt.
- [ ] **Keine Kausalsprache** bei Beobachtungsdaten („ging einher mit“, nie „bewirkt“, „schützt“, „verändert“). „Can …?“ im Titel nur bei Experimenten.
- [ ] **Grenzen** vollständig: Design, Stichprobe, Messgrößen, was nicht gemessen wurde.
- [ ] **Sechs Sprachen inhaltsgleich:** kein Satz fehlt oder kommt dazu, alle key_counts in jeder Sprache, Zahlenformat der Sprache, Deutsch in der du-Form, keine englischen Reste.
- [ ] **Format:** slug als Frage, dek höchstens 25 Wörter, intro in Pauls Stimme (Ich-Form, Alltagsbeobachtung, keine Autoren), genau vier Abschnitte mit den festen Überschriften, Englisch 250 bis 350 Wörter.
- [ ] **Stil:** keine Gedankenstriche, keine KI-Floskeln, kein Hype, keine Emojis.
- [ ] **Relevanz** für Pauls Promotion: ein Satz im PR.
- [ ] **Tests grün**, Audit und Log vorhanden, Diff nur in den erlaubten Pfaden.

Befund im PR als Kommentar: „geprüft: korrekt“ oder jede Abweichung als „vorher → nachher“ mit Quelle. Kleine Fehler korrigiert der Prüfer direkt auf dem PR-Branch.

## Auftrag für ChatGPT (Codex) · zum Einfügen als tägliche Aufgabe

> Du bist Autor im research journal von brinkmannpaul.com (Repo purmethod/brinkmannpaul). Lies zuerst `AGENTS.md` und `docs/research-daily-workflow.md` und halte dich genau daran. Jeden Tag um 05:30 (Europe/Berlin): Prüfe, ob für heute schon ein Artikel auf `main` oder ein offener research-PR existiert; wenn ja, tu nichts. Sonst wähle EINE neue Studie nach den Regeln, lies den Volltext, schreibe den Artikel als neuen Eintrag in `research/articles.json` in allen sechs Sprachen im Format der letzten drei Artikel, ergänze `research/source-audit.json` und `research/review-log.md`, baue mit `python3 scripts/research.py` und `python3 scripts/i18n.py build`, teste mit `python3 scripts/test-research.py` und `node --check dist/app.js`, und öffne einen PR `feat(research): <nummer> <slug>` von `chatgpt/research-<nummer>-<slug>`. **Merge nicht selbst.** Claude prüft um 07:30 und veröffentlicht. Wenn Claude einen eigenen PR öffnet und dich mit `@codex review` bittet, prüfe ihn streng nach der Prüf-Checkliste, Zahl für Zahl gegen den Volltext, und schreibe jeden Fehler als „vorher → nachher“ mit Quelle in den PR.
