# MIKEMON — Barcelona & Viladrau

RPG 2D retro d'estil Game Boy Color / GBA en català, fet amb HTML5 Canvas, CSS i JavaScript pur (sense pas de compilació) per a en Miquel Pairó, amb tots 61 Mikemons de la família Pairó (58 familiars + la Lynn, en Plank i en Darwin) repartits entre Barcelona i Viladrau.

## Jugar en línia

👉 **https://recasens.github.io/mikemon/**

## Estructura del projecte

- `index.html` — Carcassa de consola portàtil i punt d'entrada per a GitHub Pages
- `styles.css` — Estils mobile-first de la consola i controls tàctils
- `familyData.js` — Dades dels 61 Mikemons familiars, atacs, diàlegs, rivals salvatges i caps
- `mapData.js` — Els 6 mapes (Barcelona, Viladrau i 4 interiors) i zones d'encontre
- `sprites.js` — Motor gràfic pixel art, retrats HD/GBA i càrrega de fotos reals via `spritePath`
- `audio.js` — Sintetitzador chiptune Web Audio (música i efectes)
- `game.js` — Bucle principal, combats, captures amb Mikeballs, Mikedex, PC Mikemon, mapes i autodesat (`localStorage`)

## Afegir fotos reals de la família

Cada personatge a `familyData.js` accepta una ruta d'imatge al camp `spritePath` (per exemple `photos/gemma.jpg`). El joc mostra automàticament les fotos tant en mode **HD** com en mode pixelat **GBA** seleccionable des del menú.
