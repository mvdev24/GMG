# 05 — Piano di Upgrade Grafico ("salto di qualità")

## 1. Diagnosi onesta
Gli asset attuali (`scripts/generate-pixel-assets.mjs`) sono procedurali: rettangoli + outline automatico.
Limiti strutturali: pose rigide, pochi frame, nessun dithering/anti-banding manuale, nessuna illuminazione dipinta, tile ripetitivi.
**Ritoccare lo script non basta**: la qualità "SNES vera" nasce da sprite disegnati (a mano o con AI + pulizia manuale) e da un rendering con luce/profondità.

## 2. Due leve da usare insieme

### Leva A — Asset (il grosso del salto)
Opzioni di produzione, dalla più controllabile:
1. **Disegno manuale in Aseprite** (massima coerenza e controllo; richiede tempo vostro).
2. **AI-assisted + pulizia in Aseprite** (consigliata): generare concept/sprite sheet con tool di immagini, poi *riportarli* a palette fissa, griglia pixel e frame coerenti a mano. Non si usano mai output AI "crudi".
3. **Asset pack con licenza commerciale** come base di tileset/props (l'originalità resta su personaggi e storia). Da valutare: contraddice "pixel art originale", decidere insieme.

Prerequisito: **Art Bible** (palette master 32–48 colori per mondo, regole outline, direzione luce, proporzioni chibi dei due protagonisti, riferimenti stilistici).

### Leva B — Rendering (migliora anche gli asset attuali)
Tutte fattibili in Phaser senza nuovi asset:
- Parallasse a 4–5 strati per mondo (cielo, lontano, medio, vicino, primo piano).
- Luci dinamiche 2D (Phaser Lights / pipeline con normal map opzionale), bagliori su finestre, monete, Journey Star.
- Particelle: polvere ai passi, scintille raccolta, foglie/neve/pioggia per mondo.
- Post-FX leggeri (vignettatura, bloom soft, color grading per mondo) con fallback su iPhone.
- Squash & stretch, screen shake calibrato, hit-stop sugli impatti, trail su salti.
- Autotiling per bordi/angoli (oggi i tile sono ripetuti): 47-blob o set 16 varianti.
- Animazioni più ricche: personaggi 12–16 frame run, anticipazione/atterraggio, espressioni, animazioni abilità.

## 3. Decisioni da prendere (blocca la produzione)
- [ ] Risoluzione sprite: restare 48px o salire a **64px** per i protagonisti (più dettaglio e volti espressivi)?
- [ ] Metodo asset: manuale / AI+cleanup / pack ibrido?
- [ ] Look: pixel art "pulita SNES" vs "HD-2D" (pixel art + luce/profondità moderne, stile Octopath)? Il secondo dà l'effetto wow con meno disegno.
- [ ] Riferimento visivo preferito (3–5 giochi/immagini).

## 4. Fasi di lavoro (ognuna = una chat pulita)
1. **ART-0 Art Bible + Style Test**: palette, riferimenti, 1 mockup statico del livello 1-1.
2. **ART-1 Pilot**: Matteo (tutte le animazioni) + tileset 1-1 con autotiling + parallasse 5 strati. Valutazione insieme; se ok si scala.
3. **ART-2 Rendering**: luci, particelle, post-FX, game feel.
4. **ART-3 Personaggi/nemici/oggetti** rimanenti del mondo 1 e rifinitura UI/HUD (font pixel, cornici).
5. Replicare la pipeline per i mondi 2–8.

## 5. Criteri di accettazione
- Screenshot del 1-1 confrontato con mockup ART-0, approvato da voi.
- 60 fps su iPhone recente (Safari) e desktop.
- Nessun asset senza voce nell'Art Bible (palette/stile rispettati).
