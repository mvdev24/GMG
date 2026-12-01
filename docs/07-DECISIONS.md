# 07 — Decisioni di Progetto (registro)

Data: 2026-11-27

| Tema | Decisione |
|---|---|
| Look | **HD-2D**: pixel art + luce/profondità moderne (parallasse, luci, particelle, color grading). Miglior resa con poco tempo. |
| Asset | **Disegni generati con AI (modello immagini Gemini)** + pipeline di pulizia (ridimensionamento, quantizzazione a palette per mondo, taglio sprite sheet, rimozione sfondo). Nessun output grezzo in gioco. |
| Protagonisti | **64px** per frame (da 48px). |
| Gameplay | **Azione alla Mario**, difficoltà crescente per livelli. **Un solo giocatore** (niente co-op reale per ora; abilità cooperative = switch Matteo/Gloria). |
| Riferimenti | Super Mario, Abe's Oddysee, Rayman, Metal Slug, Bubble puzzle (macOS) |

## Implicazioni
- Da **06-GAMEPLAY-DYNAMICS**: priorità a nemici/guscio/lanciatori/torrette, boss, power-up; puzzle co-op ridotti a meccaniche di switch personaggio. Co-op a 2 giocatori: fuori scope.
- Da **Bubble puzzle**: candidato a **minigioco bonus** (stanza bonus / livello segreto) — da validare.
- Da **Metal Slug / Rayman / Abe**: boss e mid-boss spettacolari, animazioni espressive, set-piece (inseguimenti, scenari in movimento), atmosfera/profondità dei fondali.
- Da **Mario**: power-up, blocchi, guscio calciabile, bandiera/traguardo.

## Rischi noti dell'arte AI (da gestire)
- Coerenza tra frame di animazione (il punto più debole): usare character sheet di riferimento + generazione per pose, poi pulizia manuale.
- Pixel non perfetti/anti-aliasing: quantizzare a palette fissa e ridurre a griglia.
- Aspetto dei protagonisti: servono **descrizioni fisiche reali** di Matteo e Gloria (capelli, occhi, stile, accessori). Oggi sono segnaposto inventati.
- Verificare diritti d'uso/termini del servizio del modello usato.
