# Go-live: was nur Paul erledigen kann

Die Seite läuft. Teilnehmer melden sich mit Name und E-Mail an, Instructors bewerben sich mit Name, E-Mail und zwei Häkchen. Drei Dinge fehlen noch, und alle drei brauchen Zugangsdaten, die nur du hast. Der Admin zeigt unter **Admin → Overview → „Before people can book“** live an, was noch fehlt. Jede Zeile verschwindet von selbst, sobald sie erledigt ist.

## 1. Postfach für wimhofcenter.com

Stand 10.12.2026: Die Domain hat **keinen MX-Eintrag**. Mails an hello@wimhofcenter.com kommen nicht an. Die Seite verlinkt deshalb überall das Kontaktformular (/contact). Die Nachrichten landen unter **Admin → Messages**.

1. Bei einem Mail-Anbieter ein Postfach für `hello@wimhofcenter.com` einrichten. Der Anbieter muss SMTP-Versand erlauben.
2. In **Vercel → Domains → wimhofcenter.com** die DNS-Einträge des Anbieters anlegen:
   - MX
   - SPF (TXT auf `wimhofcenter.com`, beginnt mit `v=spf1`)
   - DKIM (TXT, Name gibt der Anbieter vor)
   - DMARC: TXT `_dmarc` mit `v=DMARC1; p=none`

## 2. Mail-Versand der Seite

In **Vercel → Project wimhofcenter → Settings → Environment Variables** (Production) eintragen:

| Variable | Wert |
|---|---|
| `SMTP_URL` | `smtps://hello%40wimhofcenter.com:PASSWORT@SMTP-SERVER:465` (`@` im Namen als `%40`) |
| `MAIL_FROM` | `Wim Hof Center <hello@wimhofcenter.com>` |

**Mit iCloud+ (eigene Domain bei Apple, kein Mail-Dienstleister):**

1. iCloud+ → **Eigene E-Mail-Domain** → `wimhofcenter.com` hinzufügen, `hello@wimhofcenter.com` anlegen. Die DNS-Einträge, die Apple anzeigt (MX, TXT für SPF und Bestätigung, CNAME für DKIM), in **Vercel → Domains → wimhofcenter.com → DNS** eintragen.
2. **account.apple.com → Anmeldung und Sicherheit → App-spezifische Passwörter** → eines für „Wim Hof Center“ erzeugen (Zwei-Faktor muss an sein; das Passwort wird nur einmal gezeigt).
3. In Vercel eintragen (Benutzer ist die volle **iCloud**-Adresse, z. B. `name@icloud.com`, nicht die Domain-Adresse; `@` als `%40`):
   - `SMTP_URL` = `smtp://name%40icloud.com:APP-PASSWORT@smtp.mail.me.com:587` (Port 587, STARTTLS)
   - `MAIL_FROM` = `Wim Hof Center <hello@wimhofcenter.com>`

Quelle: Apple, iCloud-Mail-Servereinstellungen (support.apple.com/kb/HT1625).

Danach neu deployen: **Deployments → … → Redeploy**. Dann unter **Admin → Mail** auf „Send me a test mail“ klicken. Die Seite sagt sofort, ob der Versand klappt, und wenn nicht, woran es liegt (Passwort, Server, Port). Klappt er, schickt „Send now“ alle wartenden Mails los.

## 3. Zahlung über Stripe

1. **Stripe → Developers → API keys**: den Live-Secret-Key (`sk_live_…`) als `STRIPE_SECRET_KEY` in Vercel eintragen. Aus einem anderen Vercel-Projekt (z. B. souralf) lässt er sich nicht kopieren: Dort ist er als „Sensitive“ gespeichert, und Vercel gibt den Wert nicht mehr heraus, auch nicht über die API. Also direkt aus Stripe holen („Reveal live key“).
2. Neu deployen.
3. **Admin → oben „Connect Stripe“** klicken. Die Seite legt den Webhook bei Stripe selbst an (`https://wimhofcenter.com/api/stripe/webhook`, die vier Checkout-Ereignisse) und speichert das Signing Secret in der eigenen Datenbank. Nichts zu kopieren, kein `STRIPE_WEBHOOK_SECRET` nötig. Beim Wechsel von Test- auf Live-Key einmal neu klicken.
   - Von Hand geht es weiterhin: Stripe → Developers → Webhooks → Add endpoint, dann `whsec_…` als `STRIPE_WEBHOOK_SECRET` in Vercel. Ein Wert in Vercel hat Vorrang.

## Was beim Einschalten passiert

Nur Stripe, noch keine Mail: Wer einen Platz hält, zahlt direkt in seinem Konto (/me), ohne Frist. Die Seite sagt das so („Pay in your account“). Niemand verliert seinen Platz, weil ihn keine Mail an die Frist erinnern könnte.

Sobald Stripe **und** Mail eingetragen sind, startet die 24-Stunden-Frist. Jeder, der bis dahin einen Platz hält, bekommt eine Mail mit Zahllink und hat ab dann 24 Stunden Zeit. Wer nicht zahlt, gibt den Platz an die Warteliste weiter. Vorher läuft keine Frist, und niemand verliert seinen Platz.

Die 24 Stunden zählen ab dem Moment, in dem die Mail tatsächlich rausgeht. Das gilt auch, wenn du sie von Hand schickst und „Mark as sent“ klickst. Schlägt der Versand fehl, zum Beispiel wegen eines falschen SMTP-Passworts, bleibt der Platz gehalten. Der Admin zeigt den Fehler dann ganz oben an.

Mails, die bis dahin in der Outbox warten, gehen beim ersten Versand raus. Dazu gehören Bewerbungsbestätigungen und Nachrichten an dich.

## Optional

- `CRON_SECRET`: Ein langer Zufallswert schützt `/api/cron` (täglich 04:17 UTC). Ohne den Wert ist der Endpunkt auf 12 Aufrufe pro Stunde und IP begrenzt.
- Wellen: unter **Admin → Weekends → Open for applications** eine Zahl eintragen, dann sind nur so viele Wochenenden buchbar. Die späteren zeigen „Opens soon“. Leer heißt: alle offen (Standard).

## Bis dahin

Teilnehmer und Instructors melden sich trotzdem an. Auf dem Gerät, auf dem sie sich angemeldet haben, sind sie eingeloggt. Für andere Geräte legen sie auf /me (Teilnehmer) bzw. im Profil (Instructors) ein Passwort fest, die Seite weist sie darauf hin. Neue Bewerbungen und Nachrichten siehst du im Admin, weil ohne Mail keine Benachrichtigung rausgeht.

Wartende Mails verschickst du bis dahin selbst:
- **Admin → Mail:** Mail aufklappen, dann „Send from your mail ↗“. Dein Mailprogramm öffnet sich mit Empfänger, Betreff und Text. Die Links darin sind frisch und 7 Tage gültig. Danach „Mark as sent“, sonst geht die Mail später noch einmal raus.
- **Instructor freigeben:** Nach „Approve“ steht auf derselben Seite „Send the welcome ↗“. Die Mail enthält den Link zum Dashboard.
- **Jemand kommt nicht rein:** Unter **Admin → People** auf „Sign-in link“ klicken, dann „Send the link ↗“. Mit dem Link setzt die Person ein Passwort.

## Im Alltag

- **Anreise-Hinweis:** unter **Admin → Weekends → A week before** einmal Adresse, Anreise, Ankunftszeit und Packliste eintragen. Die Seite mailt den Text 7 Tage vor jedem Wochenende an alle mit Platz; wer später nachrückt, bekommt ihn mit dem nächsten täglichen Lauf. Auf /me steht er zusätzlich, auch ohne Mail.
- **Der Tag danach:** unter **Admin → Weekends → The day after** einen kurzen Text (Dank, Bitte um ein paar Worte zum Wochenende). Er geht am Tag nach jedem Wochenende an alle, die einen Platz hatten. Antworten landen in deinem Postfach, Stoff für Instagram. Leer heißt: keine Mail.
- **Video-Call mit neuen Instruktoren:** unter **Admin → Applications** Datum und Link setzen, dann einmal **Invite**. Am Morgen des Call-Tags bekommt jeder Eingeladene, der noch wartet, automatisch eine Erinnerung mit Uhrzeit und Link.
- **Volles Wochenende ohne Instruktor:** ist ein Wochenende voll und hat 21 Tage vorher noch keinen Leiter, bekommen alle Instruktoren und du automatisch eine Erinnerung; 7 Tage vorher noch einmal. Der Erste, der es im Dashboard übernimmt, leitet es.
- **Bei einem Ausfall:** ist die Datenbank kurz nicht erreichbar, zeigen die Seiten den letzten guten Stand (aus dem Speicher des Servers oder der täglichen Sicherung, die der tägliche Lauf schreibt), und es geht keine Anmeldung verloren. Wochenend-Anmeldungen, Instruktor-Bewerbungen und Nachrichten landen dann im Blob-Speicher, die Person liest „We have your application“. Sobald die Datenbank wieder antwortet, trägt die nächste Seitenansicht (spätestens der tägliche Lauf) sie mit den normalen Mails ein; unter **Admin** steht solange „Kept during an outage“ mit dem Knopf **Enter them now**. Was nicht mehr eintragbar ist (Wochenende vorbei), kommt als Nachricht an dich.
- **Morgen-Mail:** Sobald Mail läuft, bekommst du jeden Morgen (gegen 5:17 Uhr) eine Zusammenfassung: neue Anmeldungen, Zahlungen, Absagen, sonstige Eingänge und die Belegung der nächsten Wochenenden. Nichts passiert, keine Mail.
- **Anfrage per DM, Telefon oder Mail:** unter **Admin → Sign-ups → Add someone** Wochenende, Name und E-Mail eintragen. Die Person bekommt dieselben Mails wie bei eigener Anmeldung.
- **An alle eines Wochenendes schreiben:** unter **Admin → Weekends** bei jedem Wochenende „Write to everyone“. Dein Mailprogramm öffnet sich, alle mit Platz stehen in BCC. Instructors haben denselben Link im Dashboard.
- **Instagram und Druck:** unter **Admin → Weekends → For Instagram and print** Story (9:16), Post (4:5) und QR-Code (SVG, druckt scharf in jeder Größe) für jedes Wochenende und für „Choose your weekend“ / „Instructors wanted“.
