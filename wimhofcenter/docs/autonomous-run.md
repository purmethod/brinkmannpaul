# Autonomous run until Friday 11 December 2026, 09:00 (Europe/Berlin)

Paul's goal, in his words: instructors can sign up, participants can sign up, as simply as possible
with name and e-mail, and the site works, at any time, for anyone interested. The Wim Hof Center
has to run and be right.

Rules for the run: build, test (unit + `e2e/flow.cjs` + `e2e/build.cjs` + crawl), commit on
`claude/wim-hof-center-platform-06dqik`, merge to `main` (production follows main), verify live
without screenshots. No fake scarcity. No secrets in the repo. Paul sets Stripe and SMTP keys
himself in Vercel; until then the 24-hour clock is paused by design.

## Backlog, in order

1. [x] Instructor application, simple: name, e-mail, "Certified Wim Hof Method instructor" yes/no,
       "Yoga teacher" yes/no, optional link to the official instructor profile, optional invitation
       code. No password (sign-in links). Admin approves with one click; a valid invitation code
       approves at once. Others hear they are invited to a monthly group video call.
       Profile (bio, portrait, country) is filled in after approval, in the dashboard.
2. [x] Admin applications page for the new shape: one-click approve/decline, profile link shown.
3. [x] Dashboard: prompt a new instructor to complete the profile; public profile only once it has a bio.
4. [x] Weekends released in waves (admin setting "open weekends": N; the rest "opens soon"). Default: all open.
5. [x] Whole-site pass: copy, empty states, mobile, focus, contrast, 404, metadata, sitemap.
6. [x] Mail texts: every mail has a sign-in link where an account is involved; plain, short.
7. [x] Reliability: errors on pages, rate limits, backups, the cron, the outbox.

## Log

- 2026-12-10: 24-hour hold, apply with name and e-mail, idea section, calendar, header — live.
- 2026-12-10: hold clock paused until Stripe and SMTP are set — live.
- 2026-12-10: simple instructor application (name, e-mail, two ticks, link, code), welcome mail, admin review — live.
- 2026-12-10: profile prompt in the dashboard; instructors page lists only profiles with a text — live.
- 2026-12-10: error pages, page audit clean (titles, h1, labels, links, phone overflow), mail texts with sign-in links, admin shows missing setup — live.
- 2026-12-10: weekends in waves (Admin → Weekends → Open for applications; empty = all), cron rate limit — live.
- 2026-12-10: no mail promised without a mailbox; the day turns at midnight Polish time (was UTC) — live.
- 2026-12-10: accessibility pass with axe-core (already in node_modules): calendar labels name the visible day, month headings in order, logo name, admin table header — live.
- 2026-12-10: nothing on screen waits for the scripts (reveal only below the fold); LCP on a slow phone under 1 s on every page (was 3.5 s on /retreats and /house) — live.
- 2026-12-10: accounts made with name and e-mail set their first password on /me or the profile (no current one asked) and sign in on any device without mail — live.
- 2026-12-10: before payments open, step 2 reads "Pay when payment opens" (home, /retreats, weekend pages) — live.
- 2026-12-10: hidden honeypot field on every public form (weekend, instructor, sign-in link, ideas): bots get no account, no place, no mail — live.
- 2026-12-10: admin checklist looks up the mail DNS of hello@wimhofcenter.com (MX, SPF, DMARC); today none exist, so mail to that address bounces — Paul must set up a mailbox — live.
- 2026-12-10: contact page /contact (name, e-mail, message): messages go to Admin → Messages with a prepared reply, and by e-mail once mail runs; footer, error page, login and /me point there instead of the address that bounces — live.
- 2026-12-10: weekend page on a phone: "Apply free ↓" at the top jumps to the form (was 1.3 screens down) — live.
- 2026-12-10: /apply: "Apply to teach ↓" in the dark top section jumps to the form (was 2 screens down on a phone) — live.
- 2026-12-10: without mail, /me and the dashboard tell an account without a password to set one (link jumps to the form) — live.
- 2026-12-10: docs/go-live.md: German go-live checklist for Paul (mailbox, SMTP, Stripe, webhook, what happens on switch-on).
- 2026-12-10: database: a connection lost before COMMIT is retried once on a fresh one (never after COMMIT); a failed read no longer shows an empty house — cached pages keep the last good version (checked with Postgres stopped), sign-in says "try again" instead of "password not right" — live.
- 2026-12-10: outbox: sign-in links in a mail are signed again when it goes out (only for the account it goes to), so mails that waited for the mailbox still open the account for 7 days — live.
- 2026-12-10: no mailbox, no dead end: Admin → Mail sends any waiting mail from the admin's own mail (fresh links) and marks it sent; after approving, the welcome with the dashboard link is ready the same way; Admin → People makes a sign-in link for anyone; per-IP limits raised (weekends 60/h, instructors 30/h) for shared mobile IPs — live.
- 2026-12-10: every page names its wimhofcenter.com address as canonical; the admin tile counts only mails still to send ("Mails to send by hand" without a mailbox) — live.
- 2026-12-10: a place held by e-mail (payments opened, moved up from the waitlist) keeps its 24 hours until that mail has gone out, by the outbox or by hand; a failing mailbox shows at the top of the admin with its error — live.
- 2026-12-10: Admin → Mail → "Send me a test mail": checks the mailbox settings at once and says what is wrong — live.
- 2026-12-10: the admin warns when Stripe runs on a test key (payments look real, no money arrives) — live.
- 2026-12-10: a waiting or failed mail goes out after the next page view (not only after the next form or the daily cron); nothing is sent while the site builds — live.
- 2026-12-10: mails held back before payments opened cannot be resent by mistake; a sign-in link during a database hiccup says "open it again in a minute" (not a 500); an expired link without mail points to the contact page — live.
- 2026-12-11: Paul: public weekends show the group size ("17 places"), no count of places left and no seat bars (admin and instructor dashboard keep the real numbers); every instructor applicant is met in the group video call (no approval by profile link alone); "Wim Hof Stiftung" set in Cormorant Garamond capitals above the Center — live.
- 2026-12-11: Build-Deadlock behoben (Schema nur bei neuer Version, Deadlock-Retry); d396748 war daran gescheitert, jetzt mit 2b0cc4a live: 17 places ohne Countdown, Videocall für alle Instructor-Bewerber, Stiftung in Cormorant Garamond; Zahlmodus „open“ (Stripe ohne Mail: im Konto zahlen, keine Frist) — live.
- 2026-12-11: Admin → „Connect Stripe“: ein Klick legt den Stripe-Webhook selbst an und speichert das Signing Secret in der Datenbank (je Key; Neu-Verbinden ersetzt den alten Webhook), STRIPE_WEBHOOK_SECRET ist nicht mehr nötig — live.
- 2026-12-11: Gruppen-Videocall: Admin → Applications trägt Termin (polnische Zeit) und Link einmal ein; „Invite the N applicants who wait“ lädt alle Wartenden mit einem Klick ein (je Call einmal, per Mail und im Konto mit Link); neue Bewerber lesen den Termin sofort. Schema-Version jetzt je Fingerprint markiert, damit alte Instanzen während eines Deploys kein DDL mehr ausführen — live.
- 2026-12-11: /apply nennt den Termin des nächsten Videocalls, sobald einer eingetragen ist — live.
- 2026-12-11: Review: die Webhook-Route liest das gespeicherte Secret höchstens alle 2 s neu (gefälschte Anfragen belasten die Datenbank nicht), der Admin liest es immer frisch; Stiftung-Schrift lädt nur einen Schnitt; Formulare offener Seiten funktionieren nach einem Deploy weiter (geprüft) — live.
- 2026-12-11: „Add to calendar“: auf /me für jedes Wochenende mit Platz (Do–So, ganztägig) und für eingeladene Bewerber der Videocall mit Uhrzeit und Link (.ics) — live.
- 2026-12-11: „Add to calendar“ auch im Instructor-Dashboard und auf der Wochenend-Seite; der Wartelisten-Hinweis volles Wochenende nennt die 24 Stunden nur, wenn die Frist wirklich läuft — live.
- 2026-12-11: Admin → People: „Remove on request“ (DSGVO) löscht Gast oder Bewerber samt Plätzen (ein gehaltener Platz geht an den Nächsten auf der Warteliste), Bewerbungen, Nachrichten, Ideen und Mails; bezahlte Plätze, Plaketten und Spenden bleiben für die Buchhaltung, Instructors und Admins sind ausgenommen; Backups laufen nach 30 Tagen ab — live.
- 2026-12-11: Bot-Falle (verstecktes Feld) heißt nicht mehr „company“: Browser-Autofill und Passwortmanager hätten es bei gespeicherter Firmenadresse ausfüllen können — dann wäre eine echte Anmeldung still als Bot verworfen worden (mit „Platz gehalten“-Meldung). Neuer neutraler Name, Ignore-Attribute für 1Password/LastPass/Bitwarden/Dashlane, eine zentrale Prüfung — live.
- 2026-12-11: Kalender: die Monatsknöpfe zeigen das ganze Jahr („Jan 2027 →“ statt „Jan 27 →“, das wie der 27. Januar las). Prüfung der ganzen Seite: axe nach den Animationen ohne echte Funde (nur Blend-Header und inaktive Kalendertage); Rate-Limits, Outbox-Wiederholung, Tages-Backup (30 Tage), Mail-Aufräumen (120 Tage) bestätigt — Backlog 5 und 7 erledigt — live.
- 2026-12-11: Lasttest über HTTP gegen den echten Server: 40 und 100 gleichzeitige Anmeldungen für ein Wochenende → exakt 17 bestätigt, Rest Warteliste, „voll“-Mail genau einmal je Instructor, keine Fehler, 100 Anfragen in 3 s (Skript e2e/burst.mjs). Backups im Blob-Store vorhanden.
- 2026-12-11: Geteilte Wochenend-Links (WhatsApp, Instagram, Mail) zeigen ein eigenes Vorschaubild: der Kreis des Hauses, daneben die Daten in der Hausschrift, „Thursday to Sunday · Śnieżka, Poland“, „Only 17 places · Applying is free“; Vorschautext ebenfalls je Wochenende. Kein veränderlicher Zustand (frei/voll) im Bild, weil Apps Vorschauen lange speichern — live.
- 2026-12-11: Datenschutz: Abschnitt „Building the house“ (Ideen, Unterstützung, Plaketten; nur der freigegebene Plakettentext ist öffentlich) und bei „Your rights“, was eine Löschung umfasst (bezahlte Plätze bleiben nur so lange, wie die Buchhaltung es gesetzlich verlangt; Tages-Backups 30 Tage). Weekend-Vorschaubilder kommen aus dem Edge-Cache — live.
- 2026-12-11: Admin → Weekends → „For Instagram“: die nächsten 12 Wochenenden als fertiges Bild zum Posten, Story (1080×1920) und Post (1080×1350), im Look des Hauses (Kreis, Daten in der Hausschrift, „Only 17 places · Applying is free“, wimhofcenter.com) — ein Klick lädt herunter — live.
- 2026-12-11: Strukturierte Daten für Google: das Haus als Organisation (Teil der Wim Hof Stiftung) auf jeder Seite, jedes Wochenende als Event mit Datum, Ort, Preis, Verfügbarkeit und Status (abgesagt → EventCancelled), damit die Wochenenden in der Suche als Termine erscheinen können — live.
- 2026-12-11: Instructors als Multiplikatoren: im Dashboard „Tell your people“ mit Story und Post („Instructor of the house“, Name, was sie unterrichten, Śnieżka), sobald ihr Profil öffentlich ist; ein geteilter Profil-Link zeigt dasselbe Bild. Lange Namen werden automatisch verkleinert und umbrochen — live.
- 2026-12-11: Weitersagen: auf jeder Wochenend-Seite „Share this weekend“ (angemeldet: „Bring someone along“) — öffnet auf dem Handy das Teilen-Menü (WhatsApp, Instagram, Nachrichten) mit dem neuen Vorschaubild, am Rechner wird der Link kopiert — live.
- 2026-12-11: „For Instagram“ zusätzlich mit den zwei Kernbotschaften als Story/Post: „Choose your weekend.“ (Only 17 places a weekend) und „Teach where the method was born.“ (Instructors wanted); geteilte Links auf /retreats und /apply zeigen dieselben Bilder — live.
- 2026-12-11: „Bring someone along“ auch unter „Your weekends“ (/me) bei jedem kommenden Wochenende — live.
- 2026-12-11: Eigene Vorschaubilder auch für /build („Build it with us.“), /house („The House“) und /instructors — jeder geteilte Link der Seite sieht jetzt nach dem Haus aus — live.
- 2026-12-11: Mail mit iCloud+ Schritt für Schritt (docs/go-live.md) und als Hinweis direkt in der Admin-Checkliste: smtp.mail.me.com:587, iCloud-Adresse als Benutzer, app-spezifisches Passwort — live.
- 2026-12-11: QR-Codes für Druck (Plakat im Haus, Flyer, Folie bei Events): /retreats, /apply, jedes Wochenende und jedes Instruktorenprofil als SVG, scharf in jeder Größe; eigener Encoder ohne Paket, mit unabhängigem Decoder geprüft; Links in Admin („For Instagram and print“) und im Instruktoren-Dashboard — live.
- 2026-12-11: Morgen-Mail für den Admin: einmal täglich (Cron), nur wenn etwas passiert ist — neue Anmeldungen (Platz oder Warteliste), Zahlungen, Absagen, sonstige Eingänge, Belegung der nächsten Wochenenden mit Leitung; startet erst mit gesetztem SMTP_URL, damit sich nichts aufstaut; Löschen auf Antrag entfernt auch Morgen-Mails mit dem Namen — live.
- 2026-12-11: Tippfehler-Hinweis bei jeder E-Mail-Eingabe (Anmeldung, Bewerbung, Kontakt, Build, Login): „anna@gmial.con“ → „Did you mean anna@gmail.com?“, ein Tipp übernimmt; Senden wird einmal angehalten, damit der Hinweis auch am Handy gesehen wird, nochmal senden schickt wie getippt — live.
- 2026-12-11: Prüfung aller 25 Seiten (öffentlich, Admin, Dashboard, /me) auf 320 px Handybreite: nur /admin/applications war 2 px zu breit (Datum-Zeit-Feld) — behoben; Lighthouse mobil: Performance 98/94, SEO 100, Best Practices 100; Sicherheits-Header vollständig — live.
- 2026-12-11: „Add someone“ im Admin (Sign-ups): wer per Nachricht, Instagram-DM oder Telefon fragt, wird mit Wochenende, Name und E-Mail eingetragen — gleicher Platz bzw. Warteliste und dieselben Mails wie bei eigener Anmeldung (mit Anmeldelink, später Zahlungslink), ein Konto pro Adresse — live.
- 2026-12-11: „Write to everyone“ pro Wochenende (Admin und Instruktoren-Dashboard): eine Mail an alle mit Platz aus dem eigenen Mailprogramm, Adressen in BCC, Betreff vorausgefüllt — live.
- 2026-12-11: Anreise-Hinweis: Admin schreibt einmal den Text („A week before“ unter Weekends: Adresse, Anreise, was mitbringen); der tägliche Lauf mailt ihn 7 Tage vor jedem Wochenende an alle mit Platz, Nachrücker bekommen ihn mit dem nächsten Lauf; ohne Text keine Mail; gespeichert in whc.meta statt neuer Spalte, damit beim Deploy keine Tabelle gesperrt wird — live.
- 2026-12-11: Admin-Checkliste nennt den fehlenden Anreise-Hinweis; Barrierefreiheit (axe) aller Formulare mit neuem E-Mail-Feld sauber — live.
- 2026-12-11: Anreise-Hinweis zusätzlich auf /me für alle mit Platz (lesbar auch ohne Mail); zweiter Admin-Text „The day after“: geht am Tag nach jedem Wochenende an alle, die da waren (Dank, Bitte um Rückmeldung → Antworten in Pauls Postfach, Stoff für Instagram), ohne Text keine Mail; beide Texte in whc.meta; Checkliste heißt jetzt „To set up“; go-live.md um „Im Alltag“ ergänzt — live.
- 2026-12-11: Ausfall-Schutz: ist die Datenbank nicht erreichbar, werden Wochenend-Anmeldung, Instruktor-Bewerbung und Nachricht im Blob-Speicher abgelegt; der tägliche Lauf (oder Admin → Enter them now) trägt sie mit den normalen Mails nach. Neuer Test e2e/outage.cjs stoppt Postgres wirklich: 20/20, Flow 123/123, Build 36/36, Unit grün.
- 2026-12-11: Notbetrieb beim Lesen: ist die Datenbank weg, zeigen alle Seiten den letzten guten Stand (Speicher der Instanz, sonst tägliche Sicherung aus dem Blob; der tägliche Lauf schreibt sie jetzt jeden Tag), nach einem Fehlschlag 20 s lang ohne erneutes Warten; Admin sieht „The data cannot be reached right now“. Die erste Seitenansicht nach dem Ausfall trägt Aufbewahrtes selbst nach; doppelte Einträge werden in der Transaktion verhindert. Kaltstart ohne Datenbank geprüft (Wochenend-Seite 200 mit Formular). outage.cjs 26/26, Flow 123/123, Build 36/36, Unit 79/79 — live.
- 2026-12-11: Erinnerung am Tag des Video-Calls: der tägliche Lauf mailt allen Eingeladenen, die noch warten, Uhrzeit und Link (einmal; nicht vorher, nicht danach, nicht an Nicht-Eingeladene). Unit 80/80, Flow 123/123 — live.
- 2026-12-11: Zahlung während eines Ausfalls: wer von Stripe zurückkommt, liest „Your place is paid“ ohne zweiten Bezahl-Knopf, auch wenn die Datenbank die Zahlung gerade nicht annehmen kann (sie wird danach erfasst, per Webhook oder beim nächsten Aufruf). Kopie-Fenster nach einem Fehlschlag auf 10 s verkürzt (neue Konten können sich danach sofort anmelden). outage.cjs 30/30, Flow 123/123 — live.
- 2026-12-11: Volles Wochenende ohne Instruktor: der tägliche Lauf erinnert alle Instruktoren und den Admin 21 und 7 Tage vorher (je einmal, nicht in den 3 Tagen nach der ersten „Who leads?“-Mail, nie bei geleiteten Wochenenden). Ausfall-Speicher nimmt nichts über Formulargröße an (Rate-Limits zählen im Ausfall nicht). Unit 81/81, Flow 123/123, outage 30/30 — live.
- 2026-12-11: Datenschutz: Satz zur Zwischenablage bei Ausfällen (privat bei Vercel, bis eingetragen, höchstens 30 Tage). Live-Smoke Handy + Desktop: Formulare sichtbar, kein Überlauf, keine Skriptfehler.
- 2026-12-11: „Rather a sure place?“: wer auf die Warteliste kommt, bekommt das nächste Wochenende mit freien Plätzen angeboten – auf der vollen Wochenend-Seite, im Wartelisten-Block nach dem Eintragen und in der Wartelisten-Mail (überspringt volle, abgesagte, gebuchte und noch nicht geöffnete Wochenenden). Unit 82/82, Flow 125/125 — live.
- 2026-12-12: Redesign als Wabenstruktur (Farben nach wimhofmethod.com, Schrift Barlow): Startseite ist ein ruhiges Wabenfeld – gleich große Waben, ganze Spalten plus halbe Waben an beiden Rändern, viele leer, einige zart getönt, Inhalte organisch verteilt (Paare, Einzelne, Lücken); sie erscheinen sanft beim Scrollen. Alle Seiten stehen auf demselben Wabenraster. Neue Seite /science mit 23 Studien (gegen PubMed/DOI geprüft, eigene Worte, Links zum Paper). Sprachwahl oben mit Buchstaben EN DE ES FR NL PT (Cookie, ganze Anmeldestrecke übersetzt). Platz für Fotos (Wim, Haus) vorbereitet, erscheinen sobald rechtefreie Bilder da sind. Unit 85/85, Flow 132/132, Build 36/36, Outage 30/30, axe 0 — live.
- 2026-12-12: Logo: „Wim Hof Stiftung“ exakt so breit wie „Wim Hof Center“ (Buchstaben gleichmäßig über die Breite verteilt, Header und Footer, alle Größen). Logo-Link nennt sich aus seinem Inhalt (axe 0). Flow 132/132 — live.
- 2026-12-12: Startseite „weniger ist mehr“: eine kurze Zeile pro Wabe („Lehre dort, wo alles angefangen hat“, „Sichere dir einen Platz“, „Schlafe in Wims Haus“ → Anmeldung, „Über das Haus“, „The Iceman · Über Wim Hof“), kein Zusatztext. Neue Seite /wim, /science jetzt ebenfalls organisch. Bewerbung als Instruktor: Bestätigungsmail in der Sprache des Bewerbers („wir haben deine Bewerbung erhalten … Videocall, in dem du dich vorstellst … wir teilen dir den Zeitpunkt mit“). Menü-Zeichen neu: eine Zeichnung, überall 2 px auf ganzen Pixeln. Unit 86/86, Flow 133/133, Build 36/36, Outage 30/30, axe 0 — live. Mails gehen erst raus, wenn SMTP_URL und MAIL_FROM in Vercel gesetzt sind.
- 2026-12-12: Wabenfeld asymmetrisch wie ein natürliches Nest: links nur ein schmaler Wabenrand, rechts etwa eine halbe Wabe (gleiche Wabengröße, Hintergrundraster mitgezogen, Abweichung ≤ 0,02 px). Flow 133/133, Textfit 0, axe 0 — live.
