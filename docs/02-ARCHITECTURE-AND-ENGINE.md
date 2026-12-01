# 02 — Architettura Tecnica & Valutazione del Motore Grafico

## 1. Il Motore Scelto: Phaser 3 + TypeScript + Vite è la scelta giusta?

**Risposta breve: sì, per questo specifico progetto è la scelta migliore.**
Il problema estetico visto nella prima build non dipendeva da Phaser 3, ma da due scelte di configurazione iniziali (`480x270` + `pixelArt: true` globale + testo a `7px–9px`), ora corrette portando il canvas a **`960x540` HD** con filtro `NEAREST` selettivo sui soli sprite pixel art e `antialias: true` su testi e UI.

### Confronto onesto con le alternative

| Tecnologia | Punti di forza | Limiti per questo progetto | Verdetto |
|---|---|---|---|
| **Phaser 3 + TS + Vite** *(scelta attuale)* | Ecosistema maturo per platform 2D, supporto nativo a spritesheet, animazioni, mappe Tiled JSON, camera, fisica Arcade veloce, output web/PWA leggero su iPhone Safari, ottimo supporto AI/TypeScript. | La fisica Arcade va integrata con logiche custom (già implementate in `Player.ts`: coyote time, jump buffer, riding su piattaforme mobili). | **Scelta ottimale** per web app + PWA iPhone con controllo totale in TS. |
| **Godot 4 (export Web)** | Ottimo editor visuale e toolset platformer completo. | Export HTML5 pesante su Safari iOS (WebAssembly + SharedArrayBuffer/thread issues su mobile browser), più macchinoso da integrare come web app leggera con QR code. | Meno adatto per distribuzione istantanea su iPhone Safari. |
| **PixiJS** | Renderer WebGL velocissimo e flessibile. | È solo un renderer: non ha scene manager, physics engine, tilemap loader né audio manager integrati (bisognerebbe costruirli da zero). | Troppo basso livello senza benefici extra. |
| **KAPLAY / Excalibur** | API ergonomiche per giochi piccoli in JS/TS. | Meno flessibile e meno diffuso di Phaser per workflow avanzati con Tiled, shader, multi-camera o livelli ricchi di meccaniche. | Buono per game jam, meno solido su avventure lunghe a 8 mondi. |

---

## 2. Cosa è stato implementato finora (Mappa del Codice)

```text
our-journey/
├── index.html                  # Host HTML + meta tag PWA iOS
├── vite.config.ts              # Alias `@/*` -> `src/*`, chunking Phaser
├── tsconfig.json               # TypeScript strict
├── scripts/
│   └── generate-pixel-assets.mjs  # Generatore PNG 16-bit (32x32 tile, 48x48 sprite) + Tiled JSON
├── public/
│   ├── manifest.webmanifest    # Configurazione PWA
│   ├── assets/                 # Spritesheet e tileset generati
│   └── maps/world1_level1.json # Export Tiled JSON del livello 1-1
└── src/
    ├── main.ts                 # Config Phaser (960x540, Scale.FIT, Arcade Physics, 4 pointers touch)
    ├── core/
    │   ├── Constants.ts        # Costanti fisiche 960x540, helper puri (Coyote, Buffer, Gravity), uiTextStyle
    │   └── EventBus.ts         # Bus eventi tipizzato zero-DOM tra LevelScene e UIScene
    ├── data/
    │   ├── types.ts            # Interfacce dati (World, Level, Platform, Enemy, Mechanism, Save)
    │   ├── characters.ts       # Statistiche e abilità di Matteo & Gloria
    │   ├── worlds.ts           # Definizione degli 8 mondi e coordinate mappa
    │   └── levels/
    │       └── world1_level1.ts# Dati completi del livello 1-1 (4 atti, 6400x864 px)
    ├── entities/
    │   ├── Player.ts           # Movimento Mario-style, coyote time, jump cut, swap, abilità
    │   └── Enemy.ts            # Pattugliamento + stomp dall'alto / knockback
    ├── systems/
    │   ├── InputSystem.ts      # Tastiera (Frecce/WASD/Spazio/E/Tab/P/M) + eventi touch
    │   ├── SaveSystem.ts       # Persistenza su localStorage (`our_journey_save_v1`) con fallback in-memory
    │   └── AudioSystem.ts      # Sintetizzatore Web Audio 16-bit (SFX + arpeggio notturno)
    ├── scenes/
    │   ├── BootScene.ts        # Preload PNG, filtro NEAREST per pixel art, registrazione animazioni
    │   ├── TitleScene.ts       # Schermata iniziale, progresso salvato, modale comandi
    │   ├── WorldMapScene.ts    # Mappa interattiva degli 8 mondi con nodi sbloccabili
    │   ├── LevelScene.ts       # Motore data-driven dei livelli (parallasse, collisioni, segreti, meccanismi)
    │   ├── UIScene.ts          # HUD parallela, toast souvenir, dialoghi, touch pad, pausa
    │   └── VictoryCutsceneScene.ts # Cutscene finale e riepilogo salvato
    └── __tests__/
        └── game.test.ts        # Suite Vitest (SaveSystem, integrità dati, fisica pura)
```

---

## 3. Contratti Chiave & Flusso Scene

### Ordine sicuro di `LevelScene.create()`
Un bug iniziale chiamava `buildCheckpoints()` prima di creare `this.player`: ogni metodo che registra `physics.add.overlap(this.player.sprite, ...)` (`buildCheckpoints`, `buildHazards`, `buildCollectibles`, `buildEnemies`, `buildJourneyStar`) **deve** essere eseguito dopo `this.player = new Player(...)`.

### Sincronizzazione `LevelScene` <-> `UIScene`
- `LevelScene` lancia `UIScene` in parallelo (`this.scene.launch(SCENES.UI)`).
- Al termine di `UIScene.create()`, `UIScene` emette `'ui:ready'` su `EventBus`.
- `LevelScene` ascolta `'ui:ready'` e risponde con `emitHudState()` (`'hud:update'`), garantendo che l'HUD sia sempre sincronizzata anche su dispositivi lenti.

### Contratti `EventBus` principali
- `'hud:update'`: aggiorna badge personaggio, HP, monete, souvenir e titolo livello.
- `'ui:ready'`: segnala che l'HUD è montata.
- `'dialogue:show'` / `'dialogue:hide'`: mostra o chiude il box narrativo in basso.
- `'souvenir:collected'`: mostra il banner toast celebrativo in alto.
- `'touch:input'`: inoltra i controlli touch (`left`, `right`, `jumpPressed`, `abilityPressed`, `swapPressed`) a `InputSystem`.
- `'level:pause-toggle'` / `'level:pause-state'` / `'level:exit-to-map'`: gestione pausa sincronizzata tra tasto `P` e modale UI.
