Arbeite das folgende Feature komplett nach CLAUDE.md und docs/guides/development-workflow.md ab: Issue anlegen (passender Meilenstein, M5 „Claude plant über MCP“, sonst der nächste offene), Branch `feat/<issue>-dish-illustrations`, ADR, CHANGELOG, Tests, `npm run lint`, `npm run typecheck`, `npm test` grün, PR mit Auto-Merge.

# Ziel

Jedes Gericht kann ein eigenes kleines Bild haben, das **Claude über den Fit-Fuel-MCP-Connector als SVG zeichnet**. Es gibt keine Bild-API, keinen neuen Netzwerkaufruf, keinen Dateispeicher: Das Bild ist ein kurzer SVG-Text am Gericht, synct und landet im Backup wie jedes andere Feld. Damit alle Bilder gleich aussehen, gibt es feste Stilregeln, eine feste Farbpalette und einen strengen Prüfer, den Server und App gemeinsam nutzen.

# Stil (gilt für Prüfer, Tool-Beschreibung und Doku)

- `viewBox="0 0 48 48"`, das Motiv liegt etwa in 6…42 auf beiden Achsen. Den runden Hintergrund zeichnet die App, nicht das SVG.
- Motiv frei: das, was das Gericht am besten erkennbar macht (Schale, Pfanne, Toast, Glas, Obst …). Ein Gefäß ist nicht Pflicht.
- Flache Flächen, keine Verläufe, keine Konturen um Formen. Nur Detail-Striche (Dampf, Stäbchen, Streifen) mit `stroke-width` 1.4–2.6 und `stroke-linecap="round"`.
- Leichte Ansicht von schräg vorn wie die Referenzen, weiche runde Formen, kleine Punkte als Zutaten-Details.
- Höchstens 30 Elemente, höchstens 6 KB. Kein Text, keine Gesichter.
- Farben nur aus der Palette (unten) oder `none`.

## Palette (`src/core/constants/dishImagePalette.ts`)

Aus den bestehenden Illustrationen:
`#E2B067 #B9773A #EF6B6B #FBE3B0 #EEDFC4 #7FA9DB #C68845 #F2D7A6 #F6E7B8 #7DB66A #BDB6A8 #9A6B45 #F0C35E #D49A34 #E8665A #F49A8F #4F86C6 #CFE3F6 #F2B8C6 #FFFFFF`

Ergänzt, damit mehr Gerichte gehen:
`#4E8F4A` (dunkles Grün), `#D9483B` (Tomate), `#6B4429` (Schokolade/Bohnen), `#F7D046` (Gelb), `#F39A3D` (Orange), `#8E6BBF` (Lila), `#F7F1E3` (Reis/Sahne).

Die Palette ist eine benannte Konstante mit kurzem Kommentar je Farbe. Erweitern ist erlaubt, dann aber nur dort.

## Referenz-SVGs (Stilvorlage; als Konstanten in `@core/dishImage/references.ts`, im Prüfer-Test als „müssen bestehen“)

Müsli:
```svg
<svg viewBox="0 0 48 48"><path d="M9 25 C 10 18 16 15 20 17 C 23 13 30 13 33 17 C 37 15 41 19 39 25 Z" fill="#E2B067"/><circle cx="15" cy="21" r="1.6" fill="#B9773A"/><circle cx="21" cy="18.5" r="1.5" fill="#B9773A"/><circle cx="35" cy="21.5" r="1.4" fill="#B9773A"/><path d="M25 20 C 27 14.5 33 14.5 32 20 C 31 23 27 24 25 20 Z" fill="#EF6B6B"/><circle cx="28.3" cy="19.4" r="0.7" fill="#FBE3B0"/><path d="M7 25 H41 C 41 34.5 33 41 24 41 C 15 41 7 34.5 7 25 Z" fill="#EEDFC4"/><path d="M9.6 30.5 C 16 32.2 32 32.2 38.4 30.5" fill="none" stroke="#7FA9DB" stroke-width="2.6" stroke-linecap="round"/></svg>
```
Eiweißbrot:
```svg
<svg viewBox="0 0 48 48"><path d="M10 22 C 6 12 14 7 20 9 C 22 6 30 6 32 9 C 38 7 44 13 38 22 V39 C 38 40.4 37 41 36 41 H12 C 11 41 10 40.4 10 39 Z" fill="#C68845"/><path d="M13.2 22 C 10.5 14.5 16 11.5 20.4 12.6 C 22.2 10.3 29.8 10.3 31.6 12.6 C 36 11.5 41.5 14.5 34.8 22 V37.8 H13.2 Z" fill="#F2D7A6"/><path d="M15 21 C 19 17.5 29 17.5 33 21 C 31 25 17 25 15 21 Z" fill="#F6E7B8"/><circle cx="20" cy="21" r="1.2" fill="#7DB66A"/><circle cx="25.5" cy="20.2" r="1.2" fill="#7DB66A"/><circle cx="29" cy="22" r="1" fill="#7DB66A"/><circle cx="18" cy="31" r="0.9" fill="#C68845"/><circle cx="24" cy="33.5" r="0.9" fill="#C68845"/><circle cx="30" cy="30" r="0.9" fill="#C68845"/></svg>
```
Nudeln:
```svg
<svg viewBox="0 0 48 48"><path d="M17 13 c -2 -3 2 -4 0 -7 M24 13 c -2 -3 2 -4 0 -7" fill="none" stroke="#BDB6A8" stroke-width="2" stroke-linecap="round"/><path d="M30 23 L 44 9 M 33 24 L 46 12" fill="none" stroke="#9A6B45" stroke-width="2.2" stroke-linecap="round"/><path d="M8 25 C 10 17.5 38 17.5 40 25 Z" fill="#F0C35E"/><path d="M11 23 q3 -3 6 0 t6 0 t6 0 t6 0" fill="none" stroke="#D49A34" stroke-width="1.6" stroke-linecap="round"/><circle cx="18" cy="20.5" r="1.6" fill="#7DB66A"/><circle cx="31" cy="21" r="1.5" fill="#E8665A"/><path d="M6 25 H42 C 42 34.5 34 41 24 41 C 14 41 6 34.5 6 25 Z" fill="#E8665A"/><path d="M9 28.5 H39" stroke="#F49A8F" stroke-width="1.8" stroke-linecap="round"/></svg>
```
Shake:
```svg
<svg viewBox="0 0 48 48"><rect x="17" y="7" width="14" height="7" rx="2.5" fill="#4F86C6"/><rect x="15" y="13" width="18" height="29" rx="6" fill="#CFE3F6"/><rect x="15" y="23" width="18" height="19" rx="6" fill="#F2B8C6"/><rect x="19" y="27" width="10" height="7" rx="2" fill="#FFFFFF" opacity="0.7"/></svg>
```

# Umsetzung

## 1. Prüfer: `src/core/dishImage/` (pur, ohne React Native/DOM, auch vom Server importiert)

- `validateDishImage(svg: string): { ok: true; svg: string } | { ok: false; errors: string[] }`. Bei Erfolg kommt das **neu geschriebene, normalisierte** SVG zurück (nur erlaubte Elemente und Attribute, Zahlen gekürzt), nie der Eingabetext.
- Eigener kleiner, strenger Parser für genau diese Teilmenge (Workers haben kein DOMParser). Alles Unbekannte ist ein Fehler, nicht stillschweigend entfernt, damit Claude die Meldung sieht und korrigiert.
- Erlaubte Elemente: `svg`, `g`, `path`, `circle`, `ellipse`, `rect`, `line`, `polyline`, `polygon`.
- Erlaubte Attribute: `viewBox` (nur `0 0 48 48`), `d`, `cx`, `cy`, `r`, `rx`, `ry`, `x`, `y`, `width`, `height`, `x1`, `y1`, `x2`, `y2`, `points`, `fill`, `stroke`, `stroke-width`, `stroke-linecap`, `stroke-linejoin`, `opacity`, `transform` (nur `translate`/`rotate`/`scale` mit Zahlen).
- Abgelehnt mit verständlicher Meldung (deutsch und englisch über i18n ist hier nicht nötig, die Meldungen gehen an Claude: englisch reicht): Farbe nicht in der Palette, `url(`, `href`, `on*`, `style`, `<text>`, `<image>`, `<use>`, `<script>`, `<foreignObject>`, Verläufe, Kommentare, CDATA, Entities, mehr als 30 Elemente, mehr als 6 KB, `stroke-width` außerhalb 1–3.
- Unit-Tests: alle vier Referenzen bestehen; je ein Test pro Ablehnungsgrund; Normalisierung ist stabil (zweimal prüfen ergibt denselben Text).

## 2. Datenmodell und Speicher (Plattform-Parität)

- `Dish` bekommt `image: string | null` (das normalisierte SVG). `DishInput` bekommt `image?: string | null`.
- Native: Spalte `image TEXT` über ein `ensureDishSchema()`-Migrationshelfer wie `ensureIngredientSchema`. Web-Backend und `StorageBackend` gleichziehen, `webBackend.test.ts` und die nativen Tests mit `sqliteExpo.test-helper.ts` erweitern.
- Sync: das Feld wandert im bestehenden Gerichte-Datensatz mit (`@core/sync/records`), Rundlauf-Test ergänzen. Backup/Restore: prüfen, dass es enthalten ist, und testen.
- Beim Speichern prüft auch die App mit `validateDishImage`; ein ungültiges Bild wird als `null` gespeichert und geloggt (`logger`).

## 3. MCP (`server/mcp/`)

- Neues Modul `dishImageTools.ts` mit Tests (`sqliteD1.test-helper.ts`):
  - `get_dish_image_style`: gibt die Stilregeln (Text wie oben), die Palette und die vier Referenz-SVGs zurück.
  - `set_dish_image { dishId, svg }`: prüft mit `validateDishImage`; bei Fehlern gibt es `errors` zurück und speichert nichts; bei Erfolg speichert es das normalisierte SVG.
  - `clear_dish_image { dishId }`.
- Die Beschreibung von `set_dish_image` enthält die Stilregeln in Kurzform und den Satz „Call get_dish_image_style first and match the references.“, damit jede Unterhaltung denselben Stil bekommt.
- `list_dishes` liefert zusätzlich `hasImage: boolean` (nicht das SVG selbst, um Antworten klein zu halten).
- Die Server-Instructions (wo die Planungsregeln stehen) um einen Satz ergänzen: Bilder für Gerichte zeichnet Claude nur auf Wunsch, nach `get_dish_image_style`.

## 4. App

- `@shared/DishImage` (Ordner mit Test, `index.ts`, `DishImage.i18n.ts` falls Texte): zeigt das SVG mit `SvgXml` aus `react-native-svg` im runden Hintergrund, den die Gerichtebilder heute schon haben; vor dem Rendern noch einmal `validateDishImage`. Ohne Bild: der bisherige Platzhalter (Buchstabe bzw. Kategorie-Bild) wie heute.
- Überall einsetzen, wo heute ein Gerichtebild oder -platzhalter steht (Gerichte-Liste/Kacheln, Planer-Zeilen, Gericht-Auswahl, Gericht bearbeiten).
- Gericht bearbeiten: Tipp aufs Bild öffnet `confirmAlert()` „Bild entfernen?“ (nur wenn ein Bild da ist). Darunter ein kleiner Hinweis, i18n in beiden Sprachen: de „Ein Bild zeichnet dir Claude über den Fit-Fuel-Connector.“ / en „Claude can draw a picture for this dish through the Fit Fuel connector.“
- `transformIgnorePatterns` nur anfassen, falls nötig (react-native-svg ist schon da).
- Komponententest: rendert mit Bild, ohne Bild und mit ungültigem Bild (fällt auf Platzhalter zurück).

## 5. Doku

- ADR „Dish pictures are SVG drawn by Claude over MCP“: warum kein Bild-API (Kosten, Schlüssel, Netzwerkregel, Stilbruch, Dateispeicher), warum strenge Teilmenge plus Palette, warum normalisiertes SVG im Datensatz.
- Architektur-Diagramm in `docs/architecture/` für Sync/MCP ergänzen, Roadmap abhaken, falls zutreffend, CHANGELOG unter `[Unreleased]` („Added: dishes can have a picture drawn by Claude“).
- Folgearbeit als Issue statt TODO: Bilder in der App vor dem Übernehmen als Vorschau bestätigen; Palette nach den ersten echten Bildern nachschärfen.

# Zum Schluss

Zeichne mit den neuen Tools testweise kein Bild in echte Daten. Sag mir am Ende, wie ich es in der App ausprobiere (z. B. in Claude: „Zeichne ein Bild für Kokosmilch-Curry“), und welche Abdeckung noch fehlt.
