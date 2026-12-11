# Etiketten für Niimbot

Web-App für kleine Niimbot-Etikettendrucker (D11, D110, D101): über 700 deutsche Vorlagen, eigener Editor, Druck direkt per Bluetooth aus Chrome auf Android, Windows oder Mac. Keine Anmeldung, kein Abo, keine Werbung.

**App öffnen:** https://demevidenemeler-coder.github.io/niimbot-etiketten/

## Funktionen
- Vorlagen für Küche, Vorrat, Gefrierschrank, Kisten, Kabel, Büro, Schule, Geschenke, Garten, süße Tiere, Obst & Gemüse u. v. m.
- Text, Symbol (über 300), Schrift, Rahmen, weiß auf schwarz, Textgröße
- Platzhalter: `{datum}`, `{datum+7}`, `{datum+3M}`, `{datum+1J}`, `{nr}` (fortlaufende Nummer)
- Eigene Vorlagen & Favoriten (lokal im Browser gespeichert)
- Export als PNG

## Hinweise
- Bluetooth im Browser gibt es nur in Chrome/Edge (nicht Safari/iPhone). Die Seite muss über https laufen.
- Die offizielle Niimbot-App vorher schließen, den Drucker nicht in den Android-Einstellungen koppeln.

## Selbst bauen
```
npm install
npm run build
```
Erzeugt `index.html` als einzelne Datei, die offline funktioniert.

Veröffentlicht wird über GitHub Pages aus dem Branch `gh-pages`. Nach Änderungen committen und `npm run deploy` ausführen.

## Danke / Lizenzen
- Druckprotokoll: [niimbluelib](https://github.com/MultiMote/niimbluelib) von MultiMote (MIT)
- Symbole: [Material Symbols](https://github.com/google/material-design-icons) (Apache 2.0), [Fluent Emoji High Contrast](https://github.com/microsoft/fluentui-emoji) (MIT)
- Schriften über Fontsource (SIL Open Font License)
- QR-Codes: qrcode-generator (MIT)

Nicht mit NIIMBOT verbunden oder von NIIMBOT unterstützt.
