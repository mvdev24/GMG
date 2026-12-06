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
> - **Nemici Mondo 1 (`enemies/enemies.png`)**: `1728x192`, **9 frame `192x192`** RGBA 32-bit filtro `LINEAR` generati da `npm run process:art` (`scripts/process-ai-art.mjs` + `scripts/generate-enemy-assets.mjs`, tema lockdown/tech): `0` Tartaruga-Guscio, `1` Lanciatore, `2` Torretta, `3` Lag Drone (da `docs/art/enemies-sheet.jpg`), `4` Guscio retratto, `5` Spinoso tech (`spiky`), `6` Caricatore tech (`charger`), `7` Guardia Firewall Scudata (`shield_guard`), `8` Salterino Molla (`hopper`).
> - **Nemici Mondo 2 (`enemies/world2_enemies.png`)**: `1728x192`, **9 frame `192x192`** RGBA 32-bit filtro `LINEAR` generati da `scripts/generate-enemy-assets.mjs` (richiamato da `npm run generate:world-assets` e `npm run process:art`, tema Toscana): `0` Tartaruga di Terracotta, `1` Lanciatore del Borgo, `2` Torretta di Pietra, `3` Corvo/Vespone Dorato, `4` Guscio di Terracotta retratto, `5` Riccio Spinoso, `6` Cinghiale Caricatore, `7` Guardia di Pietra Scudata, `8` Grillo-Rana Salterina.
> - **Nemici Mondo 3 (`enemies/world3_enemies.png`)**: `1728x192`, **9 frame `192x192`** RGBA 32-bit filtro `LINEAR` generati da `scripts/generate-enemy-assets.mjs` (`world3` in `ENEMY_SHEET_GENERATORS`, tema Cantiere & Trasloco): `0` Scatolone-Guscio, `1` Lanciatore di Mattoni, `2` Betoniera-Torretta, `3` Trapano-Drone, `4` Guscio Scatolone sigillato, `5` Chiodo Spinoso, `6` Carrello Caricatore, `7` Armadio Scudato, `8` Rullo Salterino. Selezione automatica per `worldId` / `enemyTheme` (`construction_site`) tramite `resolveEnemyTextureKey()` in `EnemyBehaviors.ts`, precaricati in `BootScene.ts` e pronti per i Mondi 4–8.
> - **Blocchi interattivi (`objects/interactive_blocks.png`)**: `320x64`, **5 frame `64x64`** RGBA 32-bit filtro `LINEAR` generati da `scripts/process-ai-art.mjs` (`npm run process:art` oppure `node scripts/process-ai-art.mjs --only=interactive`): `0` blocco `?` attivo, `1` blocco usato, `2` power-up Scudo Luce, `3` power-up **Flash Fotocamera** (`camera_flash`), `4` power-up **Stella Sprint** (`star_sprint`).
> - **Journey Star (`objects/journey_star.png`)**: `768x192`, 4 frame `192x192`.
> - **Icone PWA / iOS Home Screen (`ui/apple-touch-icon.png`, `ui/icon-512.png`)**: `180x180` e `512x512` PNG opache generate in modo ripetibile da `npm run generate:pwa-icons` (`scripts/generate-pwa-icons.mjs`) compositando il frame 0 della Journey Star HD sul cielo notturno stellato con silhouette dei tetti di Our Journey.
> - **Tileset Mondo 1 (`worlds/world1_tiles.png`)**: `1536x64`, **24 tile `64x64`** (scalati `0.5x` su griglia logica `32x32`) generati da `npm run generate:world-assets` (`scripts/generate-world-assets.mjs`, richiamato anche da `npm run process:art`), allineati a `docs/art/style-test-level-1-1.jpg`:
>   - `0–15`: set standard retrocompatibile (tetto mattoni, muro, finestra calda, Chat-Bubble, Streaming Bar, trave metallica, muro segreto incrinato, ponte olografico, spike, terminali Off/On, antenna, ringhiera, finestra spenta, cartello, lanterna checkpoint).
>   - `16–17`: angoli tetto sx/dx con cornice e grondaia.
>   - `18–20`: Chat-Bubble 3-slice continua (sx, centro, dx con codina).
>   - `21–23`: Streaming Bar 3-slice continua (sx con `▶`, centro track neon, dx con cursore luminoso).
> - **Tileset Mondo 2 (`worlds/world2_tiles.png`)**: `1536x64`, **24 tile `64x64`** (scalati `0.5x` su griglia logica `32x32`) generati dal generatore `world2` in `scripts/generate-world-assets.mjs` (`npm run generate:world-assets`, tema Toscana al tramonto dorato):
>   - `0–15`: terreno erboso/ocra toscano, pietra di borgo, finestra calda ad arco con persiane verde salvia, ponte in legno, tetto in terracotta, muretto a secco, muro segreto incrinato, ponte di luce dorata, siepe di rovi/spine, terminali in pietra Off/On, comignolo terracotta, balaustra in ferro battuto, finestra chiusa, cartello in legno, lanterna checkpoint calda.
>   - `16–17`: angoli sx/dx terreno erboso/pietra toscana.
>   - `18–20`: ponte in legno 3-slice (palo sx con corda, tavole centrali, palo dx con corda).
>   - `21–23`: tetto in terracotta / pedana borgo 3-slice (gronda sx, coppi centrali, gronda dx).
> - **Tileset Mondo 3 (`worlds/world3_tiles.png`)**: `1536x64`, **24 tile `64x64`** (scalati `0.5x` su griglia logica `32x32`) generati dal generatore `world3` in `scripts/generate-world-assets.mjs` (`npm run generate:world-assets`, tema Cantiere & Casa in Ristrutturazione):
>   - `0–15`: pavimento legno/cemento su mattoni caldi, muro mattoni rossi/caldi, finestra luminosa casa nuova, impalcatura metallica/asse legno, scatoloni del trasloco, trave acciaio/legno da cantiere, muro di mattoni fragili (crepe arancio/oro per `breaker_smash` & segreti), ponte blueprint azzurro (meccanismi e `blueprint_block`), chiodi/pericoli da cantiere, quadri elettrici Off/On, faretto/gru-lampada da cantiere, parapetto di sicurezza giallo-nero, finestra con vetri nuovi & nastro carta, cartello da cantiere, lampada checkpoint calda.
>   - `16–17`: angoli sx/dx pavimento legno/cemento.
>   - `18–20`: impalcatura metallica & assi di legno 3-slice (sx, centro, dx).
>   - `21–23`: scatoloni del trasloco 3-slice (sx, centro, dx).
> - **Collezionabili (`objects/collectibles.png`)**: `576x64`, **9 frame `64x64`** (scalati `0.5x` in livello, `0.425x` cuori HUD, `0.65x` icona toast Souvenir) generati da `npm run generate:world-assets`: `0–3` moneta ovale dorata rotante, `4` Polaroid Souvenir, `5` cuore HP, `6–7` terminale compatto Off/On, `8` scintilla indizio segreto.
> - **Meccaniche Ambientali condivise Mondi 1–8 (`objects/environmental_mechanics.png`)**: `448x64`, **7 frame `64x64`** (scalati `0.5x` su griglia logica `32x32`, filtro `LINEAR`) generati da `npm run generate:world-assets` (e `npm run process:art`): `0–1` trampolino elastico (idle / squash), `2–3` piattaforma a crollo (fessurata / tremante), `4–5` interruttore a tempo P-Switch (pronto / premuto), `6` blocco piattaforma temporanea P-Switch.
> - **Parallasse HD-2D, Luci e Particelle**: gestiti in modo modulare da `src/systems/ParallaxBackdrop.ts` (5 strati pre-bakati in `RenderTexture` a chunk `<= 1024px` con `computeParallaxOffset` per Mondo 1 notturno, Mondo 2 tramonto toscano e Mondo 3 cantiere luminoso con gru, tetti in silhouette, case con impalcature e nuvole morbide) e `src/systems/AtmosphereSystem.ts` (texture morbide procedurali `fx_glow_soft`, `fx_light_cone`, `fx_mist_wisp`, `fx_dust_puff`, `fx_spark_4pt`, `fx_mote`, pulviscolo tematizzato per mondo `startAmbientMotes(worldId)` + `emitWindDoubleJump`, `emitBrickSmashDebris`, `emitBlueprintBuild`, blend `ADD` leggero per 60 fps su iPhone Safari).
> - Per aggiungere i **Mondi 4–8**: registrare un nuovo generatore `world4..world8` in `WORLD_GENERATORS` dentro `scripts/generate-world-assets.mjs` e `ENEMY_SHEET_GENERATORS` in `scripts/generate-enemy-assets.mjs`, precaricarli in `BootScene.ts`, mapparli in `getWorldTilesetKey()` / `resolveEnemyTextureKey()` e aggiungere il relativo ramo in `buildParallaxBackdrop()`.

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
