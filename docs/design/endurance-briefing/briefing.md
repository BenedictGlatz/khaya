# Briefing für Claude Design: Ausdauer von Kraft unterscheiden

> Umgesetzt. Was daraus wurde, mit Studien und Annahmen: [`ergebnis.md`](ergebnis.md).

Khaya ist eine App für Ernährung und Training, vor allem auf dem iPhone, auf Deutsch und Englisch. Das Training ist fertig gestaltet: Baum, Plan-Blatt mit drei Reitern, Figur mit den Sätzen pro Woche. Dieses Briefing ergänzt es um **eine neue Information**. Das Vorhandene soll nicht umgestaltet werden.

## Das Problem

Boxen, Laufen oder Klettern fordern die Muskeln, bauen sie aber kaum auf. Die App kennt nur Sätze. Deshalb kommen Sportarten ohne Sätze bei den Muskeln heute gar nicht vor.

**Beispiel aus den Bildern:** Im Plan stehen 15,2 Sätze für die Schultern, die Figur sagt „Optimal“ (Bilder 02 und 04). Dass dazu zweimal pro Woche Boxen kommt (Bild 05), sieht man dort nicht. Die Schultern haben also mehr zu tun, als die App zeigt.

Boxrunden einfach in Sätze umzurechnen wäre falsch. Dann hieße es „potenziell zu viel“, und die App würde raten, Schulterübungen zu streichen, obwohl gerade die den Muskel aufbauen.

## Die Idee

Jeder Muskel hat zwei getrennte Werte:

| | Aufbau | Belastung |
|---|---|---|
| Frage | Wächst der Muskel? | Wie viel hat er insgesamt zu tun? |
| Einheit | Sätze pro Woche, wie heute | grobe Stufe: leicht, mittel, hoch |
| Kraft | zählt | zählt |
| Ausdauer | zählt nicht | zählt, nach Minuten und Anstrengung |
| Dehnen | zählt nicht | zählt nicht |

**Wer die App nutzt, soll auf einen Blick verstehen:** Meine Schultern bekommen genug Aufbautraining, und das Boxen kommt als Ausdauer noch obendrauf.

## Was zu gestalten ist

### 1. Ausdauer an der Figur und in der Liste

Orte: Reiter „Muskeln“ (Bilder 02, 03), Kachel „Sätze pro Woche“ auf der Trainingsseite und die Seite „Sätze pro Woche“ (Bild 04).

- **Die Farben der Figur sind vergeben** und bleiben allein für den Aufbau: Akzent = optimal, gedämpfter Akzent = trainiert, Orange gestreift = zu wenig, Blau = potenziell zu viel. Ausdauer braucht ein **eigenes Zeichen**, das zu jeder dieser Farben dazukommen kann. Eine Idee ist eine kleine Welle am Muskel, andere sind willkommen.
- Die Figur ist nur 150 Punkte breit. Das Zeichen muss dort noch erkennbar sein.
- Auch ein Muskel ganz ohne Sätze kann Ausdauer haben, etwa die Waden beim Laufen.
- In der Liste steht neben den Sätzen, wie stark die Ausdauer den Muskel fordert. Die Balken bleiben, wie sie sind.
- Die Legende erklärt das Zeichen, aber nur, wenn es vorkommt. „Potenziell zu viel“ macht das heute schon so.

### 2. Was ein Muskel erzählt

Ort: das Blatt eines Muskels (Bild 06). Heute listet es die Übungen, aus denen die Sätze kommen.

Neu dazu:
- die Ausdauer-Einheiten, die diesen Muskel fordern, zum Beispiel „Boxen: 54 Min. pro Woche, hart“
- die Belastung insgesamt als Stufe
- je ein Satz, was Kraft und was Ausdauer im Körper bewirkt

**Textvorschlag:**
> **Seitliche Schulter: 8,4 Sätze**
> Dazu 54 Min. Boxen pro Woche. Das trainiert die Ausdauer, baut aber kaum Muskeln auf.
>
> *Kraft:* Muskeln werden größer und stärker.
> *Ausdauer:* Herz und Kreislauf werden fitter, Muskeln halten länger durch.

### 3. Eine Sportart anlegen oder ändern

Ort: das Formular einer Übung (Bilder 08, 09), geöffnet über „Übungen“ (Bild 07). Eigene Sportarten sind beliebig: Klettern, Padel, Schwimmen. Die App kann also nichts am Namen erkennen und muss fragen:

1. **Was trainiert es vor allem?** Kraft, Ausdauer, beides oder Beweglichkeit
2. **Welche Muskeln fordert es?** Auf der Figur antippen, freiwillig. Bei Kraft gibt es heute dafür Prozentwerte je Muskel; für Ausdauer reicht „fordert es“ oder „fordert es stark“.
3. **Wie anstrengend ist es meistens?** Locker, mittel oder hart

Die Antworten 1 und 3 gelten für die Sportart und sind bei jeder weiteren Übung vorausgewählt. Bei Kraft, Cardio, Boxen und Dehnen sind alle drei schon ausgefüllt, lassen sich aber ändern. Das Anlegen soll nicht länger wirken als heute.

### 4. Die Anstrengung beim Training

Ort: das laufende Training (Bild 10). Bei Minuten und Runden lässt sich ändern, wie anstrengend es war, vorausgewählt ist der Wert der Sportart. Das muss mit einem Tipp gehen und darf niemanden aufhalten, der es ignoriert.

### 5. Ein vorsichtiger Hinweis

Folgen zwei Trainings aufeinander, die denselben Muskel stark fordern, sagt die App das einmal, ruhig und ohne Warnfarbe:

> Donnerstag Boxen, Freitag Schultern: Deine Schultern könnten dann noch müde sein.

Bitte einen Ort vorschlagen, etwa im Reiter „Ablauf“ oder bei den Vorschlägen im Reiter „Muskeln“. Es ist ein Hinweis, kein Fehler im Plan: Man kann ihn schließen, und dann bleibt er weg.

## Was dabei gelten muss

- **Keine erfundene Genauigkeit.** Belastung ist immer eine grobe Stufe, nie eine Punktzahl oder Prozentangabe.
- **Das Wort „Übertraining“ kommt nicht vor.** Das ist ein ernster Zustand über Wochen, den die App nicht erkennen kann.
- **Ausdauer ist nichts Schlechteres als Kraft.** Boxen soll nicht wirken wie „zählt nicht“.
- **Wer nur Kraft trainiert, sieht keinen Unterschied zu heute.**
- **Eigene Sportarten sind den mitgelieferten gleichgestellt.** Kein Entwurf darf davon abhängen, dass es Boxen ist. Mehrere Ausdauersportarten können denselben Muskel fordern.

## Stil

Vorbild sind die Bilder selbst, sie zeigen die echte App.

- **Schrift:** Fredoka für Überschriften und große Zahlen, Nunito für alles andere. Listeneintrag 17, Nebentext 14, Beschriftung 13.
- **Formen:** Karten mit Radius 28, Listenzeilen mit Radius 22. Im dunklen Modus haben sie einen Rand, im hellen einen weichen Schatten.
- **Akzentfarbe:** frei wählbar, also nicht immer grün. Liegt sie zu nah an Orange oder Blau, übernimmt Rosa deren Platz an der Figur. Das neue Zeichen muss sich deshalb durch seine **Form** unterscheiden, nicht durch eine weitere Farbe.

| Farbe | Dunkel | Hell |
|---|---|---|
| Hintergrund | `#131210` | `#F9F4EA` |
| Karte | `#1F1D1A` | `#FFFDF9` |
| Rand | `#3B3832` | `#EFE8DB` |
| Text | `#F6F3EC` | `#332E27` |
| Nebentext | `#CFC9BC` | `#5A5348` |
| Akzent als Fläche | `#B5E550` | `#C8E38C` |
| Akzent als Text | `#C6EE6E` | `#527021` |
| Figur: Körper | `#3F3B33` | `#E4DAC8` |
| Figur: ohne Training | `#575247` | `#CFC3AE` |
| Figur: zu wenig | `#F2B455` | `#F0AF72` |
| Figur: potenziell zu viel | `#89AFFC` | `#5F86D6` |

## Technische Grenzen

- iPhone im Hochformat, 375 bis 430 Punkte breit. Tippziele mindestens 44 × 44 Punkte, Kontrast nach WCAG AA, Farbe allein erklärt nichts.
- Hell und dunkel, Deutsch und Englisch.
- React Native. Vorhandene Teile bitte wiederverwenden: Figur, Balken, Legende, Umschalter, Chips, Blatt von unten, Hinweiszeile.
- Alles wird auf dem Gerät gerechnet, ohne Netz. Formulare speichern sich selbst.

## Was am Ende gebraucht wird

1. **Zuerst zwei bis drei Ideen für das Zeichen** an der Figur, in echter Größe, dunkel und hell, mit einer Empfehlung.
2. **Nach der Auswahl** die fünf Punkte oben im dunklen Modus, Figur, Liste und Muskel-Blatt auch hell.
3. **Diese Zustände:** nur Kraft (wie heute) · optimal und dazu viel Ausdauer · nur Ausdauer ohne Sätze · zu wenig Sätze trotz viel Ausdauer · zwei Ausdauersportarten auf einem Muskel · neue Sportart ohne Angabe von Muskeln · Hinweis zu aufeinanderfolgenden Tagen.
4. **Das Handoff** wie bei den letzten Paketen: eine `PROMPT.md` mit Verhalten, Texten und Abnahme, dazu Referenzbilder und das Zeichen als SVG. Falls Code dabei ist, als Patch auf dem aktuellen `main`.

**Bitte im Handoff festhalten:** welche Muskeln die mitgelieferten Cardio- und Boxübungen fordern und ab wann eine Belastung mittel oder hoch ist. Das sind Annahmen und sollen als solche gekennzeichnet sein, solange keine Quelle sie stützt.

## Die Bilder

Sie zeigen den Stand vom 27. Dezember 2026 mit Beispieldaten.

| Nr. | Zeigt |
|---|---|
| 01 | Trainingsseite mit dem Baum |
| 02, 03 | Plan-Blatt, Reiter „Muskeln“, dunkel und hell |
| 04 | Seite „Sätze pro Woche“, Schultern geöffnet |
| 05 | Boxtag im Reiter „Ablauf“ |
| 06 | Blatt eines Muskels |
| 07 | Übungen, unten die Sportarten |
| 08 | Neue Übung in einer eigenen Sportart |
| 09 | Übung bearbeiten: Sandsack |
| 10 | Laufendes Boxtraining |
