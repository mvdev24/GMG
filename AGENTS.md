# Our Journey – Two Players, One Story (Regole di Progetto)

Prima di iniziare qualsiasi modifica in una nuova chat, leggi `docs/04-ROADMAP-AND-STATUS.md` e i file `docs/` pertinenti al task (`01-GAME-DESIGN.md`, `02-ARCHITECTURE-AND-ENGINE.md`, `03-GRAPHICS-AND-ART-PIPELINE.md`, `06-GAMEPLAY-DYNAMICS.md`, `07-DECISIONS.md`, `08-CHARACTER-BIBLE.md`).

## Convenzioni tecniche obbligatorie
- **Stack**: Phaser 3 + TypeScript strict + Vite + Vitest.
- **Risoluzione & Rendering**: Backbuffer Full HD `1920x1080` (`RENDER_SCALE = 2` su coordinate logiche `960x540`, griglia tile `32x32`). Usare `setupHdCamera(scene)` nelle scene fisse e `cam.setZoom(RENDER_SCALE)` + `computeParallaxOffset` in `LevelScene`.
- **Asset HD**: PNG RGBA 32-bit con filtro `LINEAR` (`matteo.png`, `gloria.png`, `portraits.png`, `enemies.png`, `journey_star.png` a `192x192`; `world1_tiles.png`, `collectibles.png`, `interactive_blocks.png` a `64x64`). Pipeline ripetibili in `scripts/process-ai-art.mjs` (`npm run process:art`) e `scripts/generate-world-assets.mjs` (`npm run generate:world-assets`).
- **Architettura data-driven**: nessun codice duplicato per livello/mondo; i livelli sono definiti tramite dati in `src/data/levels/`, i mondi in `src/data/worlds.ts`, i nemici usano `EnemyBehaviors.ts`.
- **Lingua & Storia**: testi, UI e dialoghi in **italiano**; nomi di mondi/livelli in inglese. Non inventare ricordi personali della coppia: lascia segnaposti `[TODO_PERSONALIZE]` dove mancano dettagli reali.
- **Pedane mobili**: mantenere `friction.x = 1`, one-way top e sync visivo in `postupdate` (non spostare manualmente `player.sprite.x`).

## Checklist di fine task
1. Esegui `npm test` e `npm run build` (0 errori TypeScript).
2. Aggiorna `docs/04-ROADMAP-AND-STATUS.md` (e `docs/03-GRAPHICS-AND-ART-PIPELINE.md` se cambi asset/pipeline) prima di chiudere.
