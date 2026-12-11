# Punten invoeren in Smartschool

Een bladwijzer (bookmarklet) waarmee je punten uit Excel in één keer in het Smartschool-puntenboek (Skore) plakt, in plaats van ze leerling per leerling in te typen.

Je kopieert twee kolommen uit Excel (naam en punten), plakt ze in een venster bovenaan het puntenboek en klikt op een knop. De tool zoekt elke leerling op, vult het punt in en maakt een rapport met wie niet gevonden werd.

LET OP! Deze tool is nog niet uitgebreid getest. Hij werkt in firefox op mijn machine. Kijk de resultaten altijd kritisch na. 

## Voordelen

- **Tijdwinst**: een volledige klas invoeren duurt seconden in plaats van minuten.
- **Minder typfouten**: punten worden gekopieerd, niet overgetikt, en na elke invoer leest de tool de cel terug om te controleren.
- **Veilig proberen**: met "Controleer" zie je vooraf wie gevonden wordt, zonder dat er iets wordt ingevuld.
- **Duidelijk rapport**: je ziet meteen welke leerlingen niet gevonden zijn, onduidelijk zijn of niet bevestigd werden.
- **Flexibele namen**: `Emma Peeters` en `Peeters, Emma` werken allebei. Hoofdletters en accenten maken niet uit.
- **Bewaking van het maximum**: punten boven het maximum van de kolom worden niet ingevoerd, maar gerapporteerd.
- **Vergeten leerlingen**: de tool toont ook leerlingen uit het puntenboek die niet in je Excel-lijst staan.
- **Privacyvriendelijk**: alles draait lokaal in je eigen browser. Er is geen server, geen account en er worden geen gegevens doorgestuurd.
- **Geen installatie van programma's**: je hebt enkel een bladwijzer nodig.

## Installeren

Eenmalig:

1. Download `punten-invoeren.html` en open het bestand in je browser.
2. Sleep de blauwe knop **Punten invoeren** naar je bladwijzerbalk. Is die niet zichtbaar, toon hem dan met Ctrl+Shift+B (Chrome en Firefox).

Werkt de bladwijzer niet (sommige browsers of scholen blokkeren dit)? Gebruik dan de reservemethode:

1. Open het puntenboek in Smartschool en druk op F12.
2. Kies het tabblad **Console** en typ `allow pasting` gevolgd door Enter.
3. Kopieer de volledige inhoud van `punten-invoeren.js`, plak ze in de console en druk op Enter.

## Gebruiken

1. Open in Smartschool het puntenboek (klas en vak) waarin de punten moeten komen.
2. Klik op de bladwijzer **Punten invoeren**. Rechtsboven verschijnt een venster.
3. Kies de evaluatiekolom waarin de punten moeten komen.
4. Kopieer in Excel twee kolommen (naam en punten) en plak ze in het tekstvak. Een koptekstrij met "Naam" wordt genegeerd.
5. Klik op **1. Controleer** en bekijk het rapport.
6. Klik op **2. Voer punten in**.
7. Lees het eindrapport. Controleer de leerlingen die niet gevonden of niet bevestigd zijn en vul ze eventueel manueel in.

Goed om te weten:

- De tool werkt voor de klas die op dat moment openstaat.
- Probeer de eerste keer met één of twee leerlingen.
- Punten met een komma (`8,5`) of een punt (`8.5`) zijn allebei goed. Korte codes van maximaal vier tekens (bijvoorbeeld `AFW`) worden doorgegeven zoals ze zijn.
- Bestaande punten in de gekozen kolom worden overschreven.
- Klik opnieuw op de bladwijzer om het venster te sluiten.

## Technische details

**Werking**

- Eén zelfstandig JavaScript-bestand zonder afhankelijkheden of buildstap.
- Het puntenboek van Smartschool draait in een iframe (`#skore_gb_frame`) op hetzelfde domein. De tool leest daaruit de leerlingen (`.pupil_space .cell[row^="pupil_"]`) en de evaluatiekolommen (`.maxtable_container .cell[col]`).
- Namen worden genormaliseerd (kleine letters, accenten verwijderd, woorden gesorteerd) en vergeleken. Zonder exacte treffer wordt een unieke gedeeltelijke overeenkomst gebruikt en als "bijna-match" gemeld.
- Invoer gebeurt door muis- en toetsenbordevents te simuleren op de cel (klik, waarde zetten, Enter). Daarna wordt de waarde teruggelezen uit het `raw`-attribuut van de cel.

**Bestanden**

| Bestand | Inhoud |
|---|---|
| `punten-invoeren.js` | De volledige tool |
| `punten-invoeren.html` | Installatiepagina met de bladwijzer, gegenereerd uit het JS-bestand |

**Bladwijzer opnieuw genereren**

De bladwijzer is de URL-gecodeerde inhoud van het JS-bestand met `javascript:` ervoor:

```python
import urllib.parse
js = open("punten-invoeren.js", encoding="utf-8").read()
print("javascript:" + urllib.parse.quote(js, safe="()!*'~"))
```

**Beperkingen**

- Gebouwd op de HTML-structuur van het Skore-puntenboek bij Paridaensinstituut (schooljaar 2026-2027). Past Smartschool die structuur aan, dan moeten de selectors worden bijgewerkt.
- Getest op een opgeslagen kopie van het puntenboek met een nagebootste invoercel. Test dus altijd eerst met een paar leerlingen op de echte site.
- Alleen gecontroleerd in Firefox- en Chromium-achtige browsers.
- Sommige browsers of schoolbeleid blokkeren bladwijzers die code uitvoeren. Gebruik dan de console-methode.

**Privacy**

De tool bevat zelf geen leerlingdata en stuurt niets naar buiten. Namen en punten blijven in de browser. Zet geen echte leerlingnamen in voorbeelden, screenshots of issues op GitHub.

**Bijdragen**

Pull requests en issues zijn welkom. Vermeld bij een bug de browser en, indien mogelijk, de (geanonimiseerde) HTML van de betrokken cel in het puntenboek.

**Licentie**

Kies een licentie voor je repository (bijvoorbeeld MIT) en voeg een `LICENSE`-bestand toe.

**Disclaimer**

Dit is geen officieel product van Smartschool. Controleer de ingevoerde punten altijd steekproefsgewijs voor je ze definitief maakt.
