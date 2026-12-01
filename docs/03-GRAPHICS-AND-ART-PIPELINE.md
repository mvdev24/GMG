# 03 — Pipeline Grafica HD 16-Bit & Asset Workflow

## 1. Perché prima si vedeva sgranato e come è stato risolto

Nella prima versione:
1. Il gioco renderizzava su un canvas piccolo (`480x270`) con `pixelArt: true` globale e CSS `image-rendering: pixelated`.
2. Quando il browser allargava `480x270` su uno schermo Full-HD / Retina, anche **i testi (`7px–9px`) e i cerchi/pulsanti UI** venivano ingranditi a "blocchetti" (aliasing pesante), risultando sgranati e poco leggibili.
3. Gli sprite dei personaggi erano `24x24` px e i tile `16x16` px: troppo poveri di dettaglio.

### Soluzione adottata (Pipeline Ibrida 16-Bit HD)
- **Risoluzione canvas quadruplicata (2x per lato)**: `960x540` in `src/core/Constants.ts`.
- **Rendering fluido per UI e testi**: in `src/main.ts` abbiamo `pixelArt: false`, `antialias: true`, `roundPixels: true`, nessun `image-rendering: pixelated` forzato sul canvas in `index.html`, e helper `uiTextStyle()` con `resolution: 2` (Retina-ready) e font leggibili (`13px–48px`).
- **Nitidezza pixel art selettiva**: in `BootScene.create()`, ogni texture spritesheet/tileset riceve `Phaser.Textures.FilterMode.NEAREST`. Risultato: **pixel art croccante e definita + UI e testi nitidissimi**.
- **Asset 2x ridisegnati (`scripts/generate-pixel-assets.mjs`)**:
  - `matteo.png` & `gloria.png`: **`48x48` per frame** (`384x48`, 8 frame) con shading a più tonalità, occhi espressivi, zaino/mappa dettagliati e contorno nitido.
  - `world1_tiles.png`: **`32x32` per tile** (`512x32`, 16 tile).
  - `enemies.png`: **`48x48` per frame** (`192x48`, 4 frame).
  - `collectibles.png`: **`32x32` per frame** (`288x32`, 9 frame).
  - `journey_star.png`: **`48x48` per frame** (`192x48`, 4 frame).

---

## 2. Specifiche Spritesheet per Aseprite

> **AGGIORNAMENTO (pipeline HD-2D Retina — ART-1a & ART-1b)**: il backbuffer WebGL gira in **Full HD `1920x1080`** (`RENDER_SCALE = 2` su coordinate logiche `960x540` tramite `setupHdCamera` / `cam.setZoom(2)` e `computeParallaxOffset`), così anche su Mac Retina e iPhone Safari la grafica resta nitidissima senza stiramenti. Tutti gli asset principali sono ora **PNG RGBA 32-bit HD con filtro `LINEAR`**:
> - **Personaggi (`matteo.png`, `gloria.png`)**: `2496x192`, **13 frame `192x192`** da `npm run process:art` (`scripts/process-ai-art.mjs`, scalati a `0.36` in gioco): 0 idle · 1 idle speciale · 2–5 corsa · 6 salto · 7 knockback/hurt · 8 discesa/atterraggio · 9 esultanza · 10–11 extra · 12 accucciato.
> - **Ritratti (`ui/portraits.png`)**: `1152x384`, 12 frame `192x192` (riga 0 Matteo, riga 1 Gloria; 6 `DialogueEmotion`).
> - **Nemici (`enemies/enemies.png`)**: `960x192`, 5 frame `192x192` (4 archetipi da `docs/art/enemies-sheet.jpg` + frame 4 guscio retratto).
> - **Blocchi interattivi (`objects/interactive_blocks.png`)**: `192x64`, 3 frame `64x64` (`?` attivo, usato, power-up Scudo Luce).
> - **Journey Star (`objects/journey_star.png`)**: `768x192`, 4 frame `192x192`.
> - **Tileset Mondo 1 (`worlds/world1_tiles.png`)**: `1536x64`, **24 tile `64x64`** (scalati `0.5x` su griglia logica `32x32`) generati da `npm run generate:world-assets` (`scripts/generate-world-assets.mjs`, richiamato anche da `npm run process:art`), allineati a `docs/art/style-test-level-1-1.jpg`:
>   - `0–15`: set standard retrocompatibile (tetto mattoni, muro, finestra calda, Chat-Bubble, Streaming Bar, trave metallica, muro segreto incrinato, ponte olografico, spike, terminali Off/On, antenna, ringhiera, finestra spenta, cartello, lanterna checkpoint).
>   - `16–17`: angoli tetto sx/dx con cornice e grondaia.
>   - `18–20`: Chat-Bubble 3-slice continua (sx, centro, dx con codina).
>   - `21–23`: Streaming Bar 3-slice continua (sx con `▶`, centro track neon, dx con cursore luminoso).
> - **Collezionabili (`objects/collectibles.png`)**: `576x64`, **9 frame `64x64`** (scalati `0.5x` in livello, `0.425x` cuori HUD, `0.65x` icona toast Souvenir) generati da `npm run generate:world-assets`: `0–3` moneta ovale dorata rotante, `4` Polaroid Souvenir, `5` cuore HP, `6–7` terminale compatto Off/On, `8` scintilla indizio segreto.
> - **Parallasse HD-2D, Luci e Particelle**: gestiti in modo modulare da `src/systems/ParallaxBackdrop.ts` (5 strati con `computeParallaxOffset`) e `src/systems/AtmosphereSystem.ts` (texture morbide procedurali `fx_glow_soft`, `fx_light_cone`, `fx_mist_wisp`, `fx_dust_puff`, `fx_spark_4pt`, `fx_mote`, blend `ADD` leggero per 60 fps su iPhone Safari).
> - Per aggiungere i **Mondi 2–8**: registrare un nuovo generatore `world2..world8` in `WORLD_GENERATORS` dentro `scripts/generate-world-assets.mjs` e aggiungere il relativo ramo in `buildParallaxBackdrop()`.

(Le specifiche sotto per tile, nemici, collezionabili e stella restano valide; la sezione "Personaggi" 48x48 qui sotto è obsoleta.)

Quando vorrai rifinire o sostituire gli sprite a mano in **Aseprite** (o tramite generatore AI + pixel cleanup), mantieni esattamente queste dimensioni e ordine dei frame così il codice non richiede modifiche:

### Personaggi (`matteo.png`, `gloria.png`) — `384x48` (`8` frame `48x48`)
- Frame `0–1`: Idle (respiro)
- Frame `2–5`: Run (ciclo corsa a 4 frame)
- Frame `6`: Jump (salto verso l'alto)
- Frame `7`: Fall (caduta)
- *Hitbox attuale in `Player.ts`*: `24x38` con offset `(12, 8)` -> i piedi toccano la riga `y = 45` del frame.

### Tileset Mondo (`world1_tiles.png`) — `512x32` (`16` tile `32x32`)
- `0`: Tetto mattoni notturno (superficie calpestabile)
- `1`: Muro palazzo mattoni
- `2`: Finestra illuminata
- `3`: Piattaforma Chat-Bubble
- `4`: Piattaforma Streaming Bar
- `5`: Trave metallica / scala antincendio
- `6`: Muro incrinato segreto (abilità Matteo)
- `7`: Ponte olografico (abilità Gloria)
- `8`: Spike / Glitch pericolosi
- `9 / 10`: Terminale Off / On
- `11`: Antenna decorativa tetto
- `12`: Ringhiera balcone
- `13`: Finestra spenta
- `14`: Cartello narrativo
- `15`: Lanterna Checkpoint

### Nemici (`enemies.png`) — `192x48` (`4` frame `48x48`)
- `0–1`: *Signal Bug* camminata
- `2`: *Signal Bug* schiacciato
- `3`: *Lag Drone* volante

### Collezionabili (`collectibles.png`) — `288x32` (`9` frame `32x32`)
- `0–3`: Moneta rotante
- `4`: Icona Souvenir (Polaroid ricordo)
- `5`: Cuore HP
- `6–7`: Terminale compatto Off / On
- `8`: Scintilla indizio segreto

### Journey Star (`journey_star.png`) — `192x48` (`4` frame `48x48`)
- `0–3`: Stella animata con scintille rotanti.

---

## 3. Come espandere con Tiled

- La mappa esportata in `public/maps/world1_level1.json` è impostata su griglia `32x32` (`tilewidth: 32`, `tileheight: 32`).
- Nei mondi futuri (`Mondo 2+`), quando i livelli diventeranno più complessi, potremo aggiungere un loader Tiled JSON diretto dentro `LevelScene.ts` mantenendo la compatibilità con gli oggetti `platforms`, `secretZones`, `mechanisms` e `collectibles`.
