# 04 — Roadmap & Stato di Avanzamento

## Riepilogo Fasi

### Fase 1 — Fondamenta
- [x] Setup repository Vite + TypeScript + Phaser 3 + Vitest
- [x] Configurazione risoluzione HD `960x540` e pipeline grafica `32x32` / `48x48`
- [x] Movimento laterale con accelerazione/skid, Coyote Time (`105ms`), Jump Buffer (`120ms`), taglio salto variabile e gravità su apex/caduta
- [x] Collisioni continue anti-snag, piattaforme mobili con trascinamento fluido e camera con deadzone

### Fase 2 — Vertical Slice (Livello 1-1: *Lockdown & Messages*)
- [x] Ambientazione notturna lockdown (città in parallasse con finestre illuminate, chat-bubble, streaming bar)
- [x] Sprite animati originali di **Matteo** e **Gloria** (`48x48`)
- [x] Abilità speciali differenziate: **Impulso Esploratore** (Matteo apre muri segreti) e **Connessione Strategica** (Gloria attiva terminali e ponti)
- [x] 2 tipologie di nemici (*Signal Bug*, *Lag Drone*) con stomp stile Super Mario e invulnerabilità temporanea
- [x] Monete, cuori, 3 Souvenir nominativi, 2 checkpoint e **Journey Star** finale
- [x] Scena narrativa conclusiva (`VictoryCutsceneScene`) con riepilogo statistiche

### Fase 3 — Sistemi Core
- [x] Cambio personaggio istantaneo (`TAB` / touch `CAMBIA`) con salvataggio preferenza
- [x] Mappa dei mondi (`WorldMapScene`) con tutti gli 8 mondi tematici e sblocco progressivo
- [x] Salvataggio locale su `localStorage` (`SaveSystem.ts`)
- [x] Audio retro sintetizzato via Web Audio (`AudioSystem.ts`) con mute toggle
- [x] Controlli touch su schermo per mobile/iPhone + tasto `PAD` di test su desktop
- [ ] **Inventario / Album dei Ricordi**: schermata dedicata accessibile da Mappa/Titolo per rileggere tutti i Souvenir sbloccati e i dialoghi speciali
- [ ] **Personalizzazione testi `[TODO_PERSONALIZE]`** dei Livelli 1-1, 1-2, 1-3 e Boss Mondo 1 con i ricordi reali della coppia

---

## Priorità correnti (nuove)
- **ART-1a (completato)**: Backbuffer Full HD `1920x1080` (`RENDER_SCALE = 2`), personaggi Matteo/Gloria e ritratti HD `192x192` RGBA via `npm run process:art`, Journey Star HD `192x192`, fix animazione post-salto/atterraggio e fix trascinamento nativo sulle pedane mobili.
- **GP-1 + Revisione Livello 1-1 (completato)**:
  1. Integrati i 4 nemici HD (`192x192` RGBA, filtro `LINEAR`) da `docs/art/enemies-sheet.jpg` + frame guscio retratto e blocchi `?` / Scudo Luce HD (`64x64`) tramite `scripts/process-ai-art.mjs`.
  2. Refactor modulare nemici (`EnemyBehaviors.ts` + `Projectile.ts`): **Tartaruga-Guscio** (stomp -> guscio -> calciabile con combo su altri nemici), **Lanciatore** (proiettili ad arco schivabili), **Torretta fissa** (sparo lineare a intervalli, disattivabile con stomp/Gloria), **Drone volante** (pattuglia aerea con tuffo leggero).
  3. Revisione del Livello 1-1 (*Lockdown & Messages*) in stile Super Mario: difficoltà crescente nei 4 atti, blocchi `?` interattivi (monete, multi-moneta, cuore, **Scudo Luce** con indicatore HUD e aura) e blocchi nascosti scopribili da Matteo `[E]`, più deviazione proiettili / jam torrette con Gloria `[E]`.
- **ART-1b (completato)**: Ambiente HD-2D, luci, particelle e game feel del Livello 1-1:
  1. Nuovo generatore ripetibile `scripts/generate-world-assets.mjs` (`npm run generate:world-assets`, richiamato anche da `npm run process:art`) per scalare facilmente ai Mondi 2–8 (`WORLD_GENERATORS`).
  2. Tileset `public/assets/worlds/world1_tiles.png` HD `64x64` (`1536x64`, 24 tile RGBA 32-bit filtro `LINEAR` scalati `0.5x` su griglia logica `32x32`): mattoni viola scuro con rilievo, cornicioni + grondaie angolari, finestre calde e spente, 3-slice continui per Chat-Bubble azzurre (con codina) e Streaming Bar rosa neon (con `▶` e cursore), travi metalliche, muro segreto incrinato, ponte olografico, spike, terminali, antenne, ringhiere, cartelli e lanterne.
  3. Collezionabili `public/assets/objects/collectibles.png` HD `64x64` (`576x64`, 9 frame RGBA 32-bit filtro `LINEAR`: monete ovali dorate rotanti, Polaroid Souvenir, cuore HP lucido, terminali compatti Off/On, scintilla segreta).
  4. Fondale in parallasse HD-2D a 5 strati (`src/systems/ParallaxBackdrop.ts`) allineato a `RENDER_SCALE = 2`: cielo notturno multi-banda, stelle scintillanti + luna crescente con alone, skyline lontano con guglie e foschia blu-ottanio, palazzi intermedi con finestre calde, antenne e fili stesi, banchi di foschia morbida animati.
  5. Atmosfera e game feel leggeri a 60 fps (`src/systems/AtmosphereSystem.ts` + `LevelScene.ts`): aloni additivi morbidi e coni luce obliqui sulle finestre, aloni su lanterne checkpoint, monete, souvenir e Journey Star, particelle poolate (polvere passi/atterraggio, scintille raccolta/abilità/impatti, pulviscolo notturno) e hit-stop `30–50ms` sugli stomp e impatti guscio.
- **Task 4.1 — Completamento Mondo 1 (completato)**:
  1. Implementati i livelli **1-2 (*Streaming Nights*)** in `src/data/levels/world1_level2.ts` e **1-3 (*First Steps Outside*)** in `src/data/levels/world1_level3.ts`, registrati in `LevelScene.ts` e `src/data/worlds.ts` (`implemented: true`).
  2. Aggiornata la progressione su `SaveSystem.ts` (`1-1 → 1-2 → 1-3 → sblocco Mondo 2`), la selezione per livello su `WorldMapScene.ts`, il pulsante `Prossimo Livello` in `VictoryCutsceneScene.ts`, `Continua Avventura` in `TitleScene.ts` e il restart livello corrente in `UIScene.ts`.
  3. Implementato il **Boss framework modulare a macchina a stati finiti** (`src/entities/BossFsm.ts` + `src/entities/Boss.ts`) con barra HP boss in `UIScene.ts` e il Boss finale del Mondo 1 (*Blackout · Il Buffer del Lockdown*) nell'ultima arena di 1-3: 3 fasi con cariche/proiettili, stomp stile Mario e scudi tematici (`glitch_wall` / `signal_lock`) che valorizzano le abilità `[E]` di Matteo e Gloria, più sblocco della barriera verso il Souvenir finale e la Journey Star.
  4. Test automatici Vitest aggiunti per integrità dei nuovi livelli, progressione `1-1 → 1-2 → 1-3 → Mondo 2` e transizioni FSM del boss.
- **GP-2 + Task 4.2a — Sistema Abilità Sbloccabili & Mondo 2: *The First Escape* (Toscana, Livelli 2-1 e 2-2) (completato)**:
  1. Nuovo sistema data-driven `src/data/abilities.ts` + estensione retrocompatibile `SaveSystem.ts` (migrazione sicura v1→v2 con `unlockedAbilityIds` sincronizzati per mondo): Mondo 1 mantiene le abilità base (`Impulso Esploratore`, `Connessione Strategica`), mentre lo sblocco del Mondo 2 attiva **Doppio Salto** (Matteo, con scia/particelle vento, nel rispetto di coyote time e jump buffer) e **Mappa Tattica** (Gloria `[E]`, rallenta nemici/proiettili vicini per 3s ed evidenzia traiettorie, trappole e blocchi/muri segreti), con indicatore HUD live e toast sblocco in `UIScene.ts`.
  2. Estetica HD-2D del Mondo 2 (Toscana al tramonto dorato): aggiunto generatore `world2` in `scripts/generate-world-assets.mjs` (`public/assets/worlds/world2_tiles.png`, 24 tile HD `64x64` filtro `LINEAR` scalati `0.5x`), fondale in parallasse a 5 strati in `ParallaxBackdrop.ts` (cielo tramonto multi-banda, sole, colline toscane, cipressi in silhouette, casali e foschia dorata), pulviscolo dorato in `AtmosphereSystem.ts`, e caricamento multi-tileset dinamico in `BootScene.ts` e `LevelScene.ts`.
  3. Implementati i primi 2 livelli giocabili del Mondo 2: **2-1 (*Tuscan Hills*)** in `src/data/levels/world2_level1.ts` e **2-2 (*Sunset Borgo*)** in `src/data/levels/world2_level2.ts` (3 Souvenir `[TODO_PERSONALIZE]` ciascuno), con progressione `2-1 → 2-2` su `worlds.ts`, `WorldMapScene.ts`, `VictoryCutsceneScene.ts` e `TitleScene.ts` (lasciando spazio a `2-3 + Boss`).
  4. Aggiunti test Vitest (26 totali) per migrazione v1→v2 e sblocco abilità in `SaveSystem`, logica Doppio Salto e Mappa Tattica, multi-tileset e integrità dei livelli `2-1` e `2-2`.
- **Task 4.2b — Completamento Mondo 2: Livello 2-3 (*Cypress Ridge & Boss*) & Boss Toscano (completato)**:
  1. Creato `src/data/levels/world2_level3.ts` (`worldId: 2`, `world2_tiles`, atmosfera tramonto toscano): percorso crescente su tetti, ponti in legno e crinali di cipressi che mette alla prova **Doppio Salto** (+ Impulso Esploratore) di Matteo e **Mappa Tattica** (+ Connessione Strategica) di Gloria, con tutti e 4 gli archetipi nemici, blocchi `?` (incluso Scudo Luce e blocchi nascosti), 2 checkpoint, 2 zone segrete, 3 Souvenir `[TODO_PERSONALIZE]`, arena Boss e Journey Star dietro la barriera sbloccata a vittoria ottenuta.
  2. Esteso in modo data-driven il framework Boss (`BossFsm.ts` + `Boss.ts`, zero duplicazioni) con varianti tematiche per mondo (`BOSS_VARIANTS` / `getBossVariantConfig`): aggiunta la variante `tuscan_sentinel` (**La Sentinella del Borgo**, sprite HD procedurale pietra/terracotta/oro, archi alti e proiettili più rapidi pensati per Doppio Salto e Mappa Tattica, rallentabile da Gloria `[E]`, dialoghi con `[TODO_PERSONALIZE]`).
  3. Registrato `world2_level3` in `LevelScene.ts` e impostato `implemented: true` in `src/data/worlds.ts`: la progressione `2-1 → 2-2 → 2-3` è completa e la vittoria su `2-3` sblocca il **Mondo 3 (*Building Our World*)** sulla Mappa dei Mondi.
  4. Aggiunti test Vitest (30 totali) per integrità `32x32` di `2-3`, varianti tematiche del Boss e progressione `2-1 → 2-2 → 2-3 → sblocco Mondo 3`.
- **GP-3a — Dinamiche Ambientali, Combo Stomp/Guscio e Audio Dinamico per Mondo (completato)**:
  1. Aggiunte meccaniche ambientali data-driven riutilizzabili su tutti i Mondi 1–8 (`src/data/types.ts`, `src/systems/EnvironmentalMechanics.ts`, `LevelScene.ts`, `UIScene.ts`, `Player.ts`, `AtmosphereSystem.ts`) + nuovo spritesheet HD `public/assets/objects/environmental_mechanics.png` (`448x64`, 7 frame `64x64` RGBA 32-bit con filtro `LINEAR` generato da `scripts/generate-world-assets.mjs` e precaricato in `BootScene.ts`):
     - **Trampolini elastici (`springPads`)**: lancio verticale potenziato (`-900` / `-920`), animazione squash/rebound, particelle e SFX dedicato.
     - **Piattaforme a crollo (`crumblingPlatforms`)**: tremano per `550ms` al contatto da sopra, crollano disabilitando il collider con detriti/SFX e si rigenerano con fade-in dopo `3.2s`.
     - **Interruttori a tempo (`timedSwitches`, stile P-Switch)**: attivabili al contatto o da remoto con Gloria `[E]`, materializzano piattaforme temporanee e file di monete bonus per `6–6.5s`, con barra countdown HUD (`timer:status` in `UIScene.ts`), lampeggio e tick audio negli ultimi `2s`.
  2. Implementato **Sistema Combo Stomp & Guscio** (`src/systems/ComboSystem.ts` + `LevelScene.ts`): concatenare stomp senza toccare terra o abbattere più nemici con lo stesso guscio incrementa la combo (`x2`, `x3`, `x4+` -> `+1 ♥` se sotto `maxHp` altrimenti `+6` monete extra), con pop-up dorato, burst particellare e pitch audio crescente.
  3. Aggiornato `src/systems/AudioSystem.ts` con 3 colonne sonore chiptune distinte (`world1` notturno caldo, `world2` solare/toscano, `boss` adrenalinico con switch automatico all'ingresso in arena boss e fanfara + ritorno traccia mondo a vittoria ottenuta) + SFX `playSpring`, `playCrumble`, `playCombo(step)`, `playTimerTick` e `playBossVictoryFanfare`.
  4. Integrate in modo equilibrato le 3 meccaniche (2 trampolini, 2 piattaforme a crollo e 1 interruttore a tempo per ciascun livello = 5 P-Switch totali) in `1-2`, `1-3`, `2-1`, `2-2` e `2-3`, preservando raggiungibilità e tutti i Souvenir.
  5. Aggiunti 5 nuovi test Vitest (35 totali) per Combo Stomp/Guscio, piattaforme a crollo, timer `timedSwitches`, tracce audio/SFX e integrità livelli aggiornati.
- **GP-3b — Bestiario Tematico per Mondo & 4 Nuovi Archetipi di Nemici (completato)**:
  1. Esteso in modo modulare `src/entities/EnemyBehaviors.ts` (con helper puri testabili e zero duplicazioni) con 4 nuovi archetipi e `handleGloriaPulse` unificato per l'abilità `[E]` di Gloria:
     - **`spiky` (Spinoso)**: non schiacciabile dall'alto (ferisce senza Scudo Luce), eliminabile calciandogli un guscio, rallentabile da Gloria `[E]` (`0.38x` per `3.6s`) e dalla Mappa Tattica.
     - **`charger` (Caricatore)**: pattuglia finché il giocatore non entra nella linea visiva frontale, esegue telegraph con sbuffo (`520ms`), carica ad alta velocità e resta stordito `2.5s` con stelline orbitanti all'impatto contro muro o bordo piattaforma, diventando vulnerabile allo stomp.
     - **`shield_guard` (Scudato)**: blocca/respinge stomp e gusci frontali (facendo rimbalzare indietro il guscio), vulnerabile alle spalle (aggirandolo col Doppio Salto) oppure disarmabile per `3.6s` con Gloria `[E]`.
     - **`hopper` (Salterino)**: alterna pause (`950ms`) a balzi parabolici; schiacciarlo in aria conferisce un super-rimbalzo potenziato (`-790`, stile Mario/Rayman).
  2. Bestiario visivo data-driven per mondo (`worldId` / `enemyTheme` in `types.ts`, `worlds.ts`, `resolveEnemyTextureKey()` in `EnemyBehaviors.ts`, `BootScene.ts`, `Enemy.ts`, `LevelScene.ts` + overlay Mappa Tattica dedicato ai nuovi archetipi):
     - Creato `scripts/generate-enemy-assets.mjs` integrato in `scripts/process-ai-art.mjs` e `scripts/generate-world-assets.mjs`: esteso `public/assets/enemies/enemies.png` a **9 frame HD `192x192`** (`1728x192`, tema lockdown/tech con `spiky`, `charger`, `shield_guard`, `hopper`) e generato `public/assets/enemies/world2_enemies.png` (**9 frame HD `192x192`**, filtro `LINEAR`, tema Toscana: Tartaruga di Terracotta, Lanciatore del Borgo, Torretta di Pietra, Corvo/Vespone Dorato, Guscio di Terracotta, Riccio Spinoso, Cinghiale Caricatore, Guardia di Pietra Scudata, Grillo-Rana Salterina).
     - Ogni livello seleziona automaticamente lo spritesheet del proprio mondo con fallback sicuro pronto per i Mondi 3–8.
  3. Aggiornati i posizionamenti nemici nei livelli `1-2`, `1-3` (introducendo `spiky` e `hopper` tech) e in `2-1`, `2-2`, `2-3` (cast toscano completo con `charger`, `spiky`, `shield_guard` e `hopper`) mantenendo difficoltà progressiva e tutti i Souvenir intatti.
  4. Aggiunti 6 nuovi test Vitest (41 totali) per FSM e interazioni di `spiky`, `charger`, `shield_guard`, `hopper`, selezione spritesheet per mondo e integrità dei posizionamenti nei 5 livelli.
- **Deploy GitHub Pages (configurato)**:
  1. Configurato `base: './'` in `vite.config.ts`, resi relativi i percorsi in `index.html`, `public/manifest.webmanifest` e `src/scenes/BootScene.ts` (aggiornati i relativi test in `src/__tests__/game.test.ts`), più fix `TS6138` in `src/systems/SecretsController.ts`.
  2. Aggiunto workflow `.github/workflows/deploy.yml` per test, build (`npm run build`) e pubblicazione automatica di `dist/` su GitHub Pages ad ogni push su `main`.
- **GP-4 — Refactor Modulare `LevelScene`, Power-Up Attivi, Pose di Personalità, Modalità Relax & Medaglie di Livello (completato)**:
  1. Refactor modulare pulito di `src/scenes/LevelScene.ts` (ridotto da ~1490 a ~725 righe, zero regressioni sui 6 livelli `1-1..2-3`) con estrazione di 6 controller coesi e `src/systems/LevelControllerContext.ts`: `EnvironmentController.ts` (`springPads`, `crumblingPlatforms`, `timedSwitches`), `InteractiveBlocksController.ts` (blocchi `?`, blocchi nascosti e spawn power-up), `CollectiblesController.ts`, `SecretsController.ts`, `LevelGeometryBuilder.ts` e `TacticalMapOverlay.ts`, preservando intatte le pedane mobili in `LevelScene` (`friction.x = 1`, one-way top, sync in `postupdate`).
  2. Nuovi **Power-Up Attivi** (`src/systems/PowerUps.ts`, `InteractiveBlockReward`, `scripts/process-ai-art.mjs` -> `public/assets/objects/interactive_blocks.png` HD `320x64` a 5 frame `64x64`, `Player.ts`, `UIScene.ts`, `AudioSystem.ts`, `AtmosphereSystem.ts`, `Enemy.ts`) posizionati in modo equilibrato in `1-2`, `1-3`, `2-1`, `2-2` e `2-3`:
     - **Flash Fotocamera (`camera_flash`)**: `12s` / `5` scatti con badge HUD + barra/contatore (`FLASH 5/5 · ...s`) e cambio etichetta touch `ABILITÀ` → `FLASH!`; premere `[E]` / `ABILITÀ` lancia davanti al personaggio un fascio Polaroid orizzontale che abbatte tutti i nemici (inclusi `spiky` e `shield_guard`) con Combo e cancella i proiettili nel cono.
     - **Stella Sprint (`star_sprint`)**: invincibilità per `7s`, velocità `+20%`, aura dorata/iridescente + particelle, jingle e traccia dedicata `star_sprint` in `AudioSystem.ts` (con ripristino automatico della traccia del mondo/boss al termine) e abbattimento di qualsiasi nemico al contatto con Combo.
  3. Collegate le **4 Pose di Personalità** già presenti nei frame `10` e `11` di `matteo.png` e `gloria.png` (`src/systems/PersonalityPoses.ts`, `BootScene.ts`, `Player.ts`, `CollectiblesController.ts`, `LevelScene.ts`): `matteo_photo` (frame 10, con lampo morbido Polaroid su Souvenir o `camera_flash`), `matteo_anxious` (frame 11, fermo a terra con `1 HP`), `gloria_ironic` (frame 10, braccia incrociate quando torna ferma dopo danno o respawn da burrone) e `gloria_point` (frame 11, "Di qua!" su Mappa Tattica o attivazione terminale/P-Switch).
  4. **Modalità Relax & Medaglie di Livello** (`src/systems/RelaxMode.ts`, `src/systems/LevelMedals.ts`, `SaveSystem.ts` migrazione retrocompatibile v2→v3, `TitleScene.ts`, `UIScene.ts`, `WorldMapScene.ts`, `VictoryCutsceneScene.ts`):
     - **Modalità Relax** (`relaxMode: boolean`, default `false`): toggle da `TitleScene` e dal menu Pausa di `UIScene`, porta `maxHp` a `5` (HUD dinamica fino a 5 cuori) e rende indolori le cadute nei burroni (respawn al checkpoint senza perdere HP).
     - **Medaglie di Livello** (`computeLevelMedals`): 3 icone per ogni livello (`★ Completato`, `◈ Tutti i Souvenir`, `● ≥80% Monete`), esposte nei selettori e riepiloghi di `WorldMapScene` e nella card finale di `VictoryCutsceneScene`.
  5. Aggiunti 6 nuovi test Vitest (47 totali) per `camera_flash`, `star_sprint`, Pose di Personalità, `relaxMode`, `computeLevelMedals`, architettura modulare di `LevelScene` e integrità di tutti i 6 livelli (`1-1..2-3`), verificati con `npm test` e `npm run build` (0 errori TypeScript).
- **Mobile / iPhone Safari Fullscreen, Touch Gamepad Ergonomico & PWA iOS (completato)**:
  1. **Viewport Fullscreen Adattivo (`src/systems/ViewportLayout.ts`, `src/styles/mobile.css`, `index.html`, `src/main.ts`)**: rimosso il conflitto `display: flex` + `Phaser.Scale.FIT` / `expandParent: true` (`#game-container` in `display: block`, `expandParent: false`), introdotto tracking dinamico di `window.visualViewport` (`resize`/`scroll`) + `orientationchange` con `game.scale.refresh()` e safe-area (`env(safe-area-inset-*)`).
     - **Orizzontale (`landscape-touch`)**: canvas al 100% dell'altezza reale del viewport, centrato, con controlli touch ancorati ai bordi esterni (rispettando Dynamic Island e barra Home) lasciando liberi centro schermo e dialoghi.
     - **Verticale (`portrait-console`, stile Game Boy / DS)**: canvas 16:9 ancorato in alto al 100% della larghezza sotto `safe-area-inset-top` senza sovrapposizioni, e plancia console ergonomica nella metà inferiore con hint discreto `↻ Ruota in orizzontale per schermo intero`.
     - **Desktop (`desktop-centered`)**: gioco centrato a pieno viewport come prima, con tasto `PAD` in HUD per testare l'overlay touch anche su Mac/PC.
  2. **Touch Gamepad HTML Ergonomico (`src/systems/MobileGamepad.ts` + `EventBus` + `UIScene.ts`)**: sostituiti i vecchi pulsanti rettangolari dentro `UIScene.ts` mantenendo il pulsante `PAD` collegato a `'gamepad:toggle'` / `'gamepad:visibility'`. Attivo solo in `LevelScene` (nascosto automaticamente in `TitleScene`, `WorldMapScene`, `VictoryCutsceneScene` e in Pausa via `'scene:active'` e `'level:pause-state'`). Include **D-Pad continuo slide-to-steer** con tracking `pointerId` (Sinistra/Destra con settori ampi e Giù accovacciato), pulsanti multi-touch indipendenti `SALTA` (hold + doppio tap), `ABILITÀ` (etichetta/colore dinamici per Matteo/Gloria e `FLASH!` durante `camera_flash`) e `CAMBIA`, più blocchi zoom/callout/selezione su Safari iOS.
  3. **PWA Fullscreen iOS reale (`scripts/generate-pwa-icons.mjs`, `public/manifest.webmanifest`, `index.html`)**: aggiunte icone quadrate HD `public/assets/ui/apple-touch-icon.png` (`180x180`) e `public/assets/ui/icon-512.png` (`512x512`) con Journey Star su cielo notturno di Our Journey (`npm run generate:pwa-icons`), aggiornati meta tag PWA (`mobile-web-app-capable`, `apple-touch-icon`) e banner discreto/chiudibile (`localStorage`) solo su Safari iOS non-standalone (`Per giocare a tutto schermo: Condividi → Aggiungi alla schermata Home`).
  4. **Performance 60fps & Reattività Mobile iPhone Safari**:
     - Pre-baking completo dei 5 strati di parallasse in `src/systems/ParallaxBackdrop.ts` dentro `RenderTexture` statiche a chunk (`<= 1024px`, sicuro sotto i limiti WebGL iOS) e bande gradiente 32px, eliminando migliaia di vertici `Graphics` ricalcolati a ogni frame.
     - Batching WebGL pulito in `src/systems/LevelGeometryBuilder.ts` (profondità separate per aloni `ADD` vs tile `NORMAL` e budget coni luce alleggerito su mobile) + `antialias: !isTouchDevice` e `powerPreference: 'high-performance'` in `src/main.ts`.
     - Input touch a latenza ridotta in `src/systems/MobileGamepad.ts` & `src/styles/mobile.css`: eventi nativi `touchstart`/`touchmove`/`touchend` (`{ passive: false }`) con fallback pointer desktop, `DOMRect` del D-Pad cachato (zero layout reflow durante lo slide), `translate3d` GPU-composited sul thumb puck, deadzone ridotta (`0.11`) e rimozione di `backdrop-filter: blur` / animazioni `box-shadow`.
     - Cache stringhe countdown in `src/scenes/UIScene.ts` (evita upload WebGL `texImage2D` a 60Hz) e accelerazione/camera più reattive in `src/core/Constants.ts`, `src/entities/Player.ts` e `src/scenes/LevelScene.ts`.
  5. Aggiunti 6 nuovi test Vitest (53 totali) per D-Pad slide-to-steer + deadzone, calcolo layout Desktop/Landscape/Portrait, visibilità gamepad tra scene/Pausa/PAD, etichette dinamiche, rilevamento banner iOS Safari, integrazione PWA/DOM e chunking/baking performance mobile, verificati con `npm test` e `npm run build` (0 errori TypeScript).
- **PROSSIMO TASK**: **Task 3.A (Album dei Ricordi)** oppure **Task 4.3 (Mondo 3: *Building Our World*)** + personalizzazione `[TODO_PERSONALIZE]`.
- Character Bible: [08-CHARACTER-BIBLE.md](08-CHARACTER-BIBLE.md); decisioni: [07-DECISIONS.md](07-DECISIONS.md)
- **Qualità grafica**: vedi [05-ART-UPGRADE-PLAN.md](05-ART-UPGRADE-PLAN.md) (ART-0 → ART-3)
- **Dinamiche di gioco, abilità, nemici**: vedi [06-GAMEPLAY-DYNAMICS.md](06-GAMEPLAY-DYNAMICS.md) (GP-1 → GP-5)

## Pacchetti di lavoro per prossime chat (Contesti Puliti)

Scegli un singolo pacchetto per aprire una nuova sessione mirata:

1. **Task 3.A — Album dei Ricordi & Menu Souvenir**
   - Creare `MemoryAlbumScene.ts` per visualizzare i Souvenir raccolti, statistiche per livello e frasi sbloccate.
2. **Task 3.B — Potenziamento Level Engine per Tiled Tilemaps**
   - Permettere a `LevelScene.ts` di caricare direttamente livelli complessi esportati da Tiled (`.json`) oltre alla definizione TS.
3. **Task 4.1 — Completamento Mondo 1 (*The Beginning*: Livelli 1-2 e 1-3 + Boss)** ✅ *Completato*
   - Livello 1-2 *Streaming Nights*, Livello 1-3 *First Steps Outside* + Boss finale del lockdown (*Blackout · Il Buffer del Lockdown*).
4. **Task 4.2 — Mondo 2: *The First Escape* (Toscana)** ✅ *Completato*
   - Completati `world2_tiles.png`, fondale tramonto toscano, abilità Doppio Salto + Mappa Tattica, livelli `2-1` (*Tuscan Hills*), `2-2` (*Sunset Borgo*), `2-3` (*Cypress Ridge & Boss*) e Boss finale *La Sentinella del Borgo* con sblocco del Mondo 3.
5. **Task 4.3–4.8 — Mondi 3 → 8**
   - Un pacchetto dedicato per ciascun mondo (*Building Our World*, *Europe Adventures*, *Mountains & Trails*, *Japan Quest*, *Faraway Worlds*, *Scotland & Beyond*).
6. **Task 5.A — Polish Audio, PWA Offline & Icone iOS + Test Safari iPhone**
   - Service Worker offline per PWA, icone touch ad alta risoluzione (`apple-touch-icon`), ottimizzazione Safe Area su iPhone e pagina iniziale regalo + QR Code.
