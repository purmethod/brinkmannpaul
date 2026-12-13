# Symptom-Fragen zwischen den Waben · Vorschau (nicht live)

Stand 13.12.2026. Gebaut, getestet, **nicht live**. Auf wimhofcenter.com ist der Schalter `WHC_SYMPTOMS` aus. Ohne ihn ist nichts davon zu sehen.
Live geht es erst nach Pauls OK. Danach folgen die Übersetzungen in 7 Sprachen und das Einschalten.

## Was der Leser sieht

- Zwischen den Hauptwaben der Startseite stehen sechs **helle, dezent eingefärbte Waben** mit einer Frage. Ihre Farben sind Honig, Gletscher und Meer, jeweils heller als jede Hauptwabe.
- Ein Tipp öffnet den Teaser. Er besteht aus:
  - 3–6 kurzen Fakten aus Studien, nach Säulen geordnet (Ernährung · Bewegung · Schlaf · Kälte · Atem)
  - dem Knopf „Choose your weekend“
  - der Quellenliste
- Anordnung und Farben der 27 bestehenden Waben bleiben exakt gleich. Die Fragen sitzen nur auf freien Plätzen, auf jeder Bildschirmbreite.

## Die sechs Fragen

| Frage | Kern | Quellen (alle geprüft) |
|---|---|---|
| **Low testosterone?** | **Ernährung, Gewicht, Schlaf:**<br>- Ultraverarbeitetes Essen bringt bei gleichen Kalorien mehr Gewicht, und FSH sinkt.<br>- Gewichtsverlust hebt Testosteron, und zwar umso mehr, je mehr Gewicht verloren geht.<br>- Fettarme Kost senkt Testosteron um 10–15 %.<br>- Eine Woche mit 5-Stunden-Nächten senkt es ebenfalls um 10–15 %.<br>**Kälte:**<br>- 12 junge Männer trainierten 5 Tage draußen bei 2–3 °C. Eine Woche später lag ihr Testosteron 56 % über dem Ausgangswert.<br>- Rugbyspieler mit zwei Kältekammer-Gängen (−120 bis −135 °C, je 3 min) nach dem Spiel: 60 h später +143 %. Ohne Kälte: −26 %.<br>- Ein einzelnes kaltes Bad senkt es kurz. Wiederholte Kälte mit Belastung und Erholung hob es. | Preston 2025 (Cell Metab), Corona 2013, Whittaker 2021, Leproult 2011 (JAMA), Jaklová Dytrtová 2025 (Front Physiol), Health Sci Rep 2023 (Rugby), Jpn J Hyg 1991 |
| **Feeling low?** | **Ernährung:** Mit besserer Ernährung kamen viermal so viele Menschen mit Depression in Remission (32 % gegen 8 %).<br>**Bewegung:** In 218 Studien gehörten Gehen, Laufen und Krafttraining zu den wirksamsten Formen.<br>**Kälte:** Dopamin +250 %. Nach 5 Minuten im kalten Wasser fühlten sich die Teilnehmer wacher und weniger nervös.<br>**WHM-Studie mit Frauen:** etwa ein Viertel weniger Depression, Angst und Stress.<br>**Gipfel:** Studie zu Ehrfurcht in der Natur, dazu dein Satz: „Up there, yesterday weighs less, and what is left is thanks for being alive.“<br>**Am Ende:** „Research, not a treatment: depression belongs with a doctor.“ | Jacka 2017 (SMILES), Lane 2024 (BMJ), Noetel 2024 (BMJ), Šrámek 2000, Yankouskaya 2023, WHM-Frauen-RCT 2024, Sturm 2020 |
| **Stressed?** | - Atemarbeit senkt Stress (Meta-Analyse aus 12 Studien).<br>- WHM gegen Meditation über 29 Tage: mehr Energie und Ruhe unter Stress.<br>- Atem und Kälte zusammen senken Stress deutlich, jedes für sich kaum. | Fincham 2023, Sci Rep 2025, RCT 2022 |
| **Always ill?** | - 3.018 Menschen duschten am Ende 30–90 s kalt und hatten 29 % weniger Krankheitstage. Sie waren aber genauso oft krank.<br>- Kox 2014: Trainierte Männer hatten nach Endotoxin weniger Symptome. | Buijze 2016, Kox 2014 (PNAS) |
| **Trying for a baby?** | - Die Spermienzahl hat sich seit 1973 mehr als halbiert.<br>- Mit ultraverarbeitetem Essen sinken FSH und die Beweglichkeit der Spermien.<br>- Fisch, Gemüse und Obst gehen mit besseren Spermien einher.<br>- Frauen, die weniger Transfette und Zucker und mehr pflanzliches Eiweiß aßen, hatten ein Drittel des Risikos für Unfruchtbarkeit durch Eisprung-Störungen.<br>- **Pflicht-Satz:** Wer schwanger sein könnte, macht keine Atemübung und keine Kälte. | Levine 2023, Preston 2025, Salas-Huetos 2017, Chavarro 2007 |
| **Dating?** | - Wie stark ein Männerkörper wirkt, erklärt über 70 % davon, wie attraktiv Frauen ihn finden.<br>- Kraft, echtes Essen und Schlaf sind aufbaubar.<br>- Dazu Präsenz: „a body that has done something hard“. | Sell 2017 (Proc R Soc B), Leproult 2011 |

Der volle englische Text steht in `src/content/symptoms.ts`. Die Bilder liegen im Ordner `preview`.

## Was ich bewusst NICHT gebaut habe, und warum

1. **„Schizophrenia?“: Nein.**
   - Psychose und Schizophrenie gelten bei intensiver Atemarbeit als Ausschlussgrund. Hyperventilation kann bei Anfälligen eine Psychose auslösen.
   - Ein Teaser, der Menschen mit Schizophrenie ins Haus holt, holt genau die Falschen in die Atemübung.
2. **„Anorexia?“: Nein.**
   - Magersucht hat die höchste Sterblichkeit aller psychischen Erkrankungen.
   - Unterkühlung und ein sehr langsamer Puls gehören zu ihren typischen Komplikationen.
   - Kälte und Atemanhalten bei Untergewicht sind ein echtes Herz-Risiko.
3. **„Depression?“ als Wort auf der Wabe: Ich habe „Feeling low?“ genommen.**
   - Mit „Depression?“ wird die Wabe zur Werbung für die Behandlung einer Krankheit.
   - Dann gilt das Heilmittelwerbegesetz (§ 3: nur mit gesicherter Evidenz). Außerdem greift EU-weit die schwarze Liste der UGP-Richtlinie, Anhang I Nr. 17: „fälschlich behaupten, ein Produkt könne Krankheiten heilen“. Das ist ohne Einzelfallprüfung verboten.
   - „Depression kurieren durch Kälte und Atem“ ist nicht belegt. Die WHM-Studie zeigt eine Verbesserung, aber langsames Atmen wirkte fast genauso.
   - Das Wort Depression steht im Text, mit dem Satz „gehört zum Arzt“, wie schon live auf /microbiome.
4. **Kälte und Testosteron: jetzt im Text, mit Studien, ohne Versprechen.**
   - Anstieg belegt bei **wiederholter** Kälte mit Belastung:
     - Jaklová Dytrtová et al., Frontiers in Physiology 2025 (doi 10.3389/fphys.2025.1731242): n = 12 junge Sportler, 5 Tage Training draußen bei 2–3 °C. Gesamt-Testosteron +56 % eine Woche danach, direkt danach unverändert. Cortisol +54 %, Verhältnis Testosteron/Cortisol gleich. Keine Kontrollgruppe im Warmen.
     - Health Science Reports 2023 (doi 10.1002/hsr2.1227): Profi-Rugby, n = 11. Zwei Ganzkörper-Kältekammer-Gänge nach dem Spiel: Speichel-Testosteron 60 h später +143 %, ein Gang +36 %, ohne Kälte −26 %.
   - Abfall bei **einem einzelnen** kalten Bad: Jpn J Hyg 1991 (−10 % im Wasser), 2019 (Eisbad nach Krafttraining bremst den Anstieg), 2025 (ein Bad unter 4 °C senkt es). Das steht im Text als ein Satz.
   - Beide Studien sind klein. Der Text sagt deshalb nur, was gemessen wurde: „raised it“, nicht „raises yours“.
   - Pauls eigenes Blutbild ist n = 1 und keine Studie. Es kann als seine persönliche Geschichte mit echten Laborwerten in den Text, nicht als Beleg.
5. **„Männliche und weibliche Polarität“ beim Kinderwunsch:** Dafür gibt es keine Studie. Im Text steht deshalb nur „three days for the two of you“.

## Rechtliches, kurz

- Die Fragen sind Fragen, keine Versprechen. Jeder Satz hat eine Quelle, und es gibt kein „heilt“ und kein „garantiert“.
- Vor dem Live-Gang empfehle ich eine kurze Prüfung durch einen Anwalt für Wettbewerbs- und Heilmittelwerberecht, vor allem für „Feeling low?“ und „Trying for a baby?“.

## Nach Pauls OK

1. Änderungswünsche einarbeiten
2. Übersetzung in DE, ES, FR, NL, PL, AR, RU
3. Schalter auf Vercel setzen (`WHC_SYMPTOMS=1`) oder fest einschalten
4. Testen, live stellen, live prüfen
