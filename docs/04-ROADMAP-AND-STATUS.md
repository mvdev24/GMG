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
- **PROSSIMO TASK**: Personalizzazione `[TODO_PERSONALIZE]` + **Task 3.A (Album dei Ricordi)** oppure **Task 4.2 (Mondo 2: The First Escape · Toscana)**.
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
4. **Task 4.2 — Mondo 2: *The First Escape* (Toscana)**
   - Nuovo tileset/palette tramonto toscano (`world2_tiles.png`), nuovi nemici tematici, 3–4 livelli e boss.
5. **Task 4.3–4.8 — Mondi 3 → 8**
   - Un pacchetto dedicato per ciascun mondo (*Building Our World*, *Europe Adventures*, *Mountains & Trails*, *Japan Quest*, *Faraway Worlds*, *Scotland & Beyond*).
6. **Task 5.A — Polish Audio, PWA Offline & Icone iOS + Test Safari iPhone**
   - Service Worker offline per PWA, icone touch ad alta risoluzione (`apple-touch-icon`), ottimizzazione Safe Area su iPhone e pagina iniziale regalo + QR Code.
