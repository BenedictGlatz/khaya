# Briefing für Claude Design: Training überarbeiten, Umschalter im Vorrat

Khaya ist eine App für Ernährung und Training. Sie wird vor allem auf dem iPhone genutzt, auf Deutsch und Englisch. Der Stil steht bereits und stammt aus dem Canvas „Fit Fuel Redesign“ (so hieß die App früher).

Der Bereich **Training** ist danach in kurzer Zeit gewachsen: Die Funktionen wurden gesammelt, aber nie gemeinsam gestaltet. Jetzt sollen **alle Trainings-Screens zum Stil der App passen und übersichtlich werden**. Dazu kommt ein kleines Thema im Vorrat.

Die Funktionen selbst sind gut und sollen bleiben. Gesucht sind Ordnung, Hierarchie und der richtige Platz für jedes Element. Umbauen, verschieben und auf eigene Seiten auslagern ist ausdrücklich erlaubt.

## Was am wichtigsten ist

1. **Übungsliste:** Ihre vier Ebenen sind kaum zu unterscheiden. Das ist das dringendste Problem.
2. **Trainingsseite:** Sie ist zu lang, und Pläne, Wochentage/Rhythmus und Sätze pro Woche brauchen einen besseren Platz.
3. **Sätze pro Woche:** Körperbild und Balken sollen aussehen, als gehörten sie zur App.
4. **Trainingstag** und die übrigen Trainings-Screens.
5. **Umschalter Zutaten/Einkauf** im Vorrat.

## 1. Übungsliste

Bild 08. Dieselbe Liste erscheint an zwei Stellen: beim Hinzufügen zu einem Trainingstag und als Übungsbibliothek hinter „Übungen“.

**Heute untereinander:**

| Ebene | Beispiel | Aussehen heute |
|---|---|---|
| Sportart | Kraft, Cardio, Boxen | Chips |
| Muskelgruppe (nur bei Kraft) | Alle, Brust, Rücken, Schultern … | exakt dieselben Chips |
| Überschrift | Brust. Ist eine Gruppe gewählt, stehen hier ihre einzelnen Muskeln | fett |
| Übung | Bankdrücken (Langhantel) | ebenfalls fett |

**Problem:** Die Sportart sieht aus wie ihre Unterkategorie, und die Übungen wiegen optisch fast so viel wie ihre Überschrift. Man erkennt nicht, was wozu gehört.

**Ziel:** Auf einen Blick sehen, in welcher Sportart und Muskelgruppe man ist, und eine Übung schnell finden.

**Muss weiter gehen:**
- 83 mitgelieferte Übungen, dazu eigene. Auch eigene Sportarten sind möglich, die Zahl der Sportarten ist also offen.
- Die Suche durchsucht alle Sportarten.
- Beim Hinzufügen: Ein Tipp fügt die Übung hinzu, auch mehrfach. Die Anzahl („2 ×“) ist sichtbar, ein Minus nimmt eine wieder heraus.
- Über das Plus oben entsteht eine neue Übung.

## 2. Trainingsseite

Bilder 01 (dunkel), 02 (hell) und 03 (Rhythmus). Mit vier Trainingstagen ist die Seite rund zweieinhalb Bildschirme lang.

**Heute von oben nach unten:** Titel mit Knopf „Übungen“ · Name des Plans mit Link „Pläne“ · Umschalter Wochentage/Rhythmus · Trainingstage · „Tag hinzufügen“ · Sätze pro Woche · letzte Trainings. Läuft gerade ein Training, steht oben zusätzlich „Weiter: …“.

### Pläne
Der Link „Pläne“ wirkt unter dem Knopf „Übungen“ fehl am Platz. Beide führen zu etwas Übergeordnetem, sehen aber verschieden aus. Hinter „Pläne“ (Bild 09) wählt man den aktiven Plan, benennt um, löscht und legt neue an.

### Wochentage oder Rhythmus
Das funktioniert sehr gut, nur der Platz ist fraglich. Es ist eine Einstellung des Plans, die man selten ändert, steht aber an der auffälligsten Stelle.
- **Wochentage:** Jeder Trainingstag hat feste Wochentage.
- **Rhythmus:** Die Tage folgen aufeinander, mit Pausentagen dazwischen, zum Beispiel Push, Pull, Beine, Pause. Die Chips zeigen den Ablauf, heute ist gefüllt. Ein Tipp auf einen anderen Chip macht diesen zu heute.

Die Wahl zwischen beiden darf umziehen. **Was heute dran ist** und das Verschieben im Rhythmus sollten schnell erreichbar bleiben.

### Sätze pro Woche
Bild 04 zeigt die Karte mit geöffnetem Rücken. Sie nimmt etwa die Hälfte der Seite ein.

**Zuerst zu klären:** Passt sie besser an einen anderen Ort, etwa auf eine eigene Seite mit einer kurzen Zusammenfassung hier? Bitte einen Vorschlag machen.

**In jedem Fall neu gestalten:**
- **Körperbild:** Es wirkt anatomisch und technisch, während die App rund, weich und freundlich ist. Vorder- und Rückseite sollen bleiben, und jeder Muskel soll antippbar sein.
- **Balken darunter:** Elf Zeilen mit Balken, Strich und Rahmen wirken wie ein Diagramm aus einem anderen Programm.

**Was die Anzeige sagen muss:**
- Sätze pro Woche je Muskelgruppe. Dropsätze stehen getrennt dahinter, zum Beispiel „12,8 + 2“.
- Vier Zustände: nicht trainiert, zu wenig, trainiert, im besten Bereich oder darüber.
- Das Minimum, um Muskeln zu halten (heute der Strich), und der beste Bereich für den Aufbau (heute der Rahmen). Beide hängen von der Trainingserfahrung ab, der beste Bereich auch davon, ob der Muskel als schwach oder stark markiert ist.
- Unterarme und sonstige Beinmuskeln haben keine Grenzen.
- Aufgeklappt: die einzelnen Muskeln und die Wahl Schwach/Normal/Stark.
- Die Erklärtexte sind Hinweise, die man in den Einstellungen ausschalten kann. Die Anzeige muss auch ohne sie verständlich sein.

### Letzte Trainings
Die drei neuesten, „Alle“ öffnet die ganze Liste (Bild 13).

## 3. Trainingstag

Bilder 05 (Wochentage), 06 (Rhythmus) und 07 (Übung aufgeklappt). Die Seite hat zwei Aufgaben: das Training **starten** und es **bearbeiten**. Heute stehen Name und Wochentage oben, und die Übungen beginnen erst in der Mitte.

**Enthalten sein müssen:**
- Name, dazu Wochentage oder im Rhythmus die Pausentage danach und der Platz im Plan
- die Übungen mit ihrer Vorgabe: Sätze × Wiederholungen („3 × 8“), Minuten („20 min“) oder Runden („6 × 3 min“)
- je Übung einstellbar: Sätze, Wiederholungen, Dropsätze und Pause, bei Cardio nur Minuten, beim Boxen Runden, Rundenlänge und Pause; außerdem Herausnehmen
- Sortieren durch Halten und Ziehen
- „Starten“, „Erledigt“ (trägt das ganze Training mit einem Tipp ein) und Tag löschen

Ein Tag kann Kraft, Cardio und Boxen mischen. Alles speichert sich selbst, einen Speichern-Knopf gibt es nicht.

## 4. Übrige Trainings-Screens

Zu diesen Screens gibt es keine einzelnen Wünsche. Sie sollen zum neuen Aufbau passen.

- **Laufendes Training** (Bilder 10 und 11): Wird im Studio einhändig und zwischen den Sätzen bedient. Große Ziele und gute Lesbarkeit gehen hier vor. Je Satz Gewicht und Wiederholungen eintragen und abhaken, danach läuft die Pause. Cardio hat Minuten, Distanz und Puls, Boxen hat Runden, die sich auch alle auf einmal abhaken lassen.
- **Übung bearbeiten** (Bild 12): Name, Sportart, gemessen in Sätzen, Minuten oder Runden, trainierte Muskeln in Prozent. Wurde die Übung schon trainiert, steht dort auch ihr Verlauf als Graph.
- **Vergangene Trainings** (Bild 13)
- **Trainingskarte auf Start** (Bild 14): Sagt, was heute dran ist, und bietet „Erledigt“, „Fällt aus“ und an Ruhetagen „Heute trainieren“. Es gibt sie auch als kleine Kachel. Bitte nur anpassen, wo der neue Stil es verlangt.

## 5. Vorrat: Umschalter Zutaten/Einkauf

Bilder 15 und 16. Der Tab „Vorrat“ enthält zwei Ansichten. Der kleine Umschalter oben links steht dort anstelle eines Titels und ist eher hinderlich.

**Gesucht:** eine bessere Idee für den Wechsel. Wenn keine überzeugt, darf der Umschalter bleiben und besser gestaltet werden.

**Rahmen:**
- Beide Ansichten bleiben in einem Tab, denn die Leiste unten ist mit fünf Tabs voll.
- Seitliches Wischen ist schon belegt, es wechselt den Tab.
- Der Einkauf wird im Laden mit einer Hand bedient.
- Der grüne Kopf im Einkauf mit Summe und Fortschritt gehört zum Stil.

## Stil

Vorbilder sind Start (Bild 17) und Gerichte (Bild 18).

- **Schrift:** Fredoka für Überschriften und große Zahlen, Nunito für alles andere. Seitentitel 30, Abschnitt 22, Listeneintrag 17, Nebentext 14, Beschriftung 13.
- **Formen:** Karten mit Radius 28 und Innenabstand 18, Listenzeilen mit Radius 22. Im dunklen Modus haben Karten einen neutralen Rand von 5, Listenzeilen von 2. Im hellen Modus ersetzt ein weicher Schatten den Rand.
- **Abstände:** Seitenrand 20, zwischen Abschnitten 26, zwischen Listenzeilen 10.

| Farbe | Dunkel | Hell |
|---|---|---|
| Hintergrund | `#131210` | `#F9F4EA` |
| Karte | `#1F1D1A` | `#FFFDF9` |
| Kleine Fläche | `#2A2824` | `#F7F1E6` |
| Rand | `#3B3832` | `#EFE8DB` |
| Text | `#F6F3EC` | `#332E27` |
| Nebentext | `#CFC9BC` | `#5A5348` |
| Akzent als Fläche | `#B5E550` | `#C8E38C` |
| Akzent als Text | `#C6EE6E` | `#527021` |
| Text auf Akzent | `#172200` | `#29380B` |
| Warnung als Fläche | `#F2B455` | `#F5C99A` |
| Warnung als Text | `#F2B455` | `#99592B` |

- **Akzentfarbe:** Man kann sie frei wählen. Kein Entwurf darf davon abhängen, dass sie grün ist.
- **Maskottchen:** Das Chamäleon taucht in der App immer wieder auf und darf auch im Training vorkommen, wo es passt.

## Technische Grenzen

- iPhone im Hochformat, 390 × 844 Punkte. Unten schwebt die Leiste mit fünf Tabs und bleibt stehen.
- Tippziele mindestens 44 × 44 Punkte, Text mit Kontrast nach WCAG AA. Farbe allein darf nichts erklären.
- Hell und dunkel. Deutsche Texte sind lang und müssen Platz haben, etwa „Bankdrücken mit Pause (Langhantel)“.
- Die App ist mit React Native gebaut. Vorhandene Teile wie Karte, Chips, Umschalter, Stepper und Fortschrittsbalken lassen sich wiederverwenden. Neue Teile sind möglich, am besten wenige, die mehrfach vorkommen.

## Was am Ende gebraucht wird

1. **Zuerst die Struktur:** zwei bis drei Varianten für den Aufbau der Trainingsseite und für die Übungsliste, mit einer Empfehlung. Dazu ein bis zwei Ideen für den Vorrat.
2. **Nach der Auswahl alle Trainings-Screens** im dunklen Modus, die wichtigsten auch hell: Trainingsseite, Übungsliste und Sätze pro Woche.
3. **Die Zustände:** noch kein Plan, laufendes Training, Rhythmus und Wochentage, Übung mehrfach gewählt, Muskel ausgewählt, zu wenig Sätze.
4. **Für die Umsetzung:** Maße, Farben und Schriftgrößen der neuen Teile. Das Körperbild als SVG, mit einer eigenen Form je Muskelgruppe: Brust, Rücken, Schultern, Bizeps, Trizeps, Unterarme, Bauch, Quadrizeps, Beinbeuger, Gesäß, sonstige Beinmuskeln.

## Die Bilder

Die Daten darin sind Beispiele.

| Nr. | Zeigt |
|---|---|
| 01, 02 | Trainingsseite in ganzer Länge, dunkel und hell |
| 03 | Trainingsseite mit Rhythmus |
| 04 | Sätze pro Woche, Rücken geöffnet |
| 05, 06, 07 | Trainingstag: Wochentage, Rhythmus, Übung aufgeklappt |
| 08 | Übungen hinzufügen |
| 09 | Pläne |
| 10, 11 | Laufendes Training: Kraft, dann Cardio und Boxen |
| 12 | Übung bearbeiten |
| 13 | Vergangene Trainings |
| 14 | Trainingskarte auf Start |
| 15, 16 | Vorrat: Zutaten und Einkauf |
| 17, 18 | Stilvorbilder: Start und Gerichte |
