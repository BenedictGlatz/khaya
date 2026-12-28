# Ergebnis: Ausdauer neben Kraft

Antwort auf [`briefing.md`](briefing.md), Stand 28. Dezember 2026. Entschieden ist der Weg in [ADR 0073](../../adr/0073-endurance-stands-beside-the-sets.md).

## Entscheidung in einem Satz

Die Figur gehört der Kraft. Ausdauer ist eine Zeile mit den Minuten der Woche und ein Wort am Muskel. Nur wer ausschließlich Ausdauer trainiert, sieht sie auf der Figur, in Weiß bis Grau.

| Im Plan | Figur | Dazu |
|---|---|---|
| Nur Kraft | Sätze, wie bisher | nichts, alles bleibt wie bisher |
| Nur Ausdauer | drei Stufen eines neutralen Tons | Balken mit denselben drei Stufen |
| Beides | Sätze, wie bisher | Zeile „Ausdauer“ mit Ziel, „Ausdauer hoch“ oder „mittel“ in der Liste |

**Kein Zeichen an der Figur:** Das Briefing hatte eines verlangt. Rand, Punkt, Welle und Streifen wurden gezeichnet und verworfen, weil die Figur damit zu dicht wird. Deshalb gibt es auch keine SVG-Datei dafür.

**Kein Schalter:** Er versteckt immer eine Hälfte und wirkt wie ein Entweder-oder. Empfohlen ist beides.

## Was die Studien sagen

„In der App“ nennt das Thema in `src/shared/StudyNote`. Der Text erscheint dort, sobald **Einstellungen → Allgemein → Studien anzeigen** an ist, immer mit Link zur Quelle.

### Beides zusammen (`enduranceAndStrength`, unter der Ausdauer-Zeile)

| Aussage | Zahl | Quelle | Wie sicher |
|---|---|---|---|
| So viel wird empfohlen | 150–300 min mäßig oder 75–150 min intensiv pro Woche, dazu Kraft für alle großen Muskelgruppen an mindestens 2 Tagen | [WHO 2020](https://www.who.int/europe/news-room/fact-sheets/detail/physical-activity) | Leitlinie |
| Beides gegenüber keinem von beidem | Sterberisiko −40 % (RR 0,60; 0,54–0,67), Herz-Kreislauf −46 %, Krebs −28 %; je 3 Studien, rund 581.000 bis 586.000 Personen | [Momma et al. 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9209691) | Beobachtung. Die Autoren stufen die Sicherheit für Sterberisiko, Herz-Kreislauf und Krebs selbst als **sehr gering** ein |
| Ab wann mehr wenig bringt | Ausdauer: −15 % bei 1 h, −27 % bei 3 h pro Woche, danach flach (unter 60 Jahren). Kraft: −11 % bei einmal pro Woche, flach ab ein- bis zweimal | [Coleman et al. 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC10064988), 416.420 US-Erwachsene | Beobachtung, Angaben der Befragten |

Coleman et al. fanden den **zusätzlichen** Nutzen von Kraft neben Ausdauer in ihrem Leitlinien-Modell nur selten statistisch gesichert. Die 40 % dürfen in der App deshalb nie ohne „Zusammenhang, kein Beweis“ stehen.

### Nimmt Ausdauer Muskeln weg? (`trainingBoth`, im Blatt eines Muskels)

| Aussage | Zahl | Quelle | Wie sicher |
|---|---|---|---|
| Muskeln und Maximalkraft wachsen mit beidem so gut wie mit Kraft allein | 43 Studien | [Schumann et al. 2022](https://pubmed.ncbi.nlm.nih.gov/34757594/) | Übersicht über Trainingsstudien |
| Schnellkraft kann weniger zunehmen, vor allem in derselben Einheit | dieselbe | dieselbe | dieselbe |
| Einzelne Muskelfasern wachsen etwas weniger | 15 Studien, SMD −0,23 (−0,46 bis −0,00) | [Lundberg et al. 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9474354) | gerade an der Grenze (p = 0,050) |

### Müde Muskeln am nächsten Tag (`tiredMuscles`, unter dem Ablauf)

| Aussage | Zahl | Quelle | Wie sicher |
|---|---|---|---|
| Nach Ausdauer ist die Kraft der Beine vorübergehend geringer | 15 Studien, SMD 0,79 | [Markov et al. 2022](https://pubmed.ncbi.nlm.nih.gov/34878640/) | Nur trainierte Männer, nur Beine. Gelesen ist die Zusammenfassung; wie lange es anhält, steht dort nicht |

Die Quelle stützt „könnten müde sein“, **nicht** den Abstand von einem Tag und nicht die Schultern. Darum bleibt es ein Hinweis im Konjunktiv.

### Wie anstrengend? (`effort`, im Formular)

Der Sprechtest des [CDC](https://www.cdc.gov/physical-activity-basics/measuring/): mäßig heißt sprechen, aber nicht singen; intensiv heißt nur ein paar Worte ohne Luftholen. „Locker“ gibt es dort nicht, das ist eine Ergänzung der App.

## Annahmen ohne Quelle

Diese Werte sind geschätzt. Sie stehen als benannte Konstanten im Code und dürfen in der App nie als Zahl erscheinen.

| Annahme | Wert | Ort |
|---|---|---|
| Locker zählt für die Empfehlung wie mittel | 1 min = 1 min; hart = 2 min (WHO) | `endurance.ts` |
| Belastung eines Muskels | Minuten × Anstrengung (0,5 / 1 / 2) × „fordert es“ 0,5 oder „stark“ 1; ein Satz zählt 6 | `endurance.ts` |
| Stufen | mittel ab 30, hoch ab 90 pro Woche | `endurance.ts` |
| Hinweis bei zwei Tagen hintereinander | ab 24 pro Training, etwa vier Sätze oder 12 harte Minuten, an beiden Tagen; mindestens eines davon Ausdauer | `backToBack.ts` |
| Cardio ist meistens mittel, Boxen hart, Seilspringen hart | | `enduranceKinds.ts`, `exerciseLibrary.ts` |
| Eigene Sportart nach Minuten oder Runden, zu der nichts gesagt ist | Ausdauer, mittel | `enduranceKinds.ts` |

Geforderte Muskeln der mitgelieferten Übungen, **fett** = stark:

| Übung | Fordert |
|---|---|
| Cardio (allgemein) | nichts, da unbekannt |
| Laufband | **Waden**, Quadrizeps, Beinbeuger, Gesäß |
| Fahrrad-Ergometer | **Quadrizeps**, Gesäß, Beinbeuger, Waden |
| Rudern (Ergometer) | **Quadrizeps**, **Latissimus**, Trapez, Teres, unterer Rücken, Gesäß, Beinbeuger, Bizeps, Unterarme |
| Treppensteiger | **Quadrizeps**, **Gesäß**, Beinbeuger, Waden |
| Crosstrainer | Quadrizeps, Gesäß, Beinbeuger, Waden |
| Seilspringen | **Waden**, Quadrizeps, seitliche Schulter, Unterarme |
| Schattenboxen | **vordere Schulter**, seitliche Schulter, Trizeps, Bauch, Waden |
| Sandsack, Pratzentraining | **vordere** und **seitliche Schulter**, Trizeps, Bizeps, Unterarme, Bauch, Waden |
| Boxbirne | **vordere** und **seitliche Schulter**, Unterarme |
| Sparring | **vordere** und **seitliche Schulter**, Trizeps, Bizeps, Bauch, Quadrizeps, Waden |

## Was sich gegenüber dem Briefing geändert hat

- Die Belastung insgesamt steht nur im Blatt eines Muskels, und nur wenn ihn Ausdauer fordert.
- „Leicht“ steht nicht in der Liste neben den Sätzen, damit sie ruhig bleibt. Im Plan nur mit Ausdauer erscheint es.
- Neu ist das Ziel der WHO in der Ausdauer-Zeile.
- Die Anstrengung im Training wird festgehalten, ändert aber die Woche im Plan nicht. Die rechnet mit dem Üblichen der Übung.
