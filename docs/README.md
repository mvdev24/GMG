# Documentazione di Progetto — Our Journey (Two Players, One Story)

Questa cartella (`docs/`) è la **memoria condivisa e fonte unica di verità** del videogioco.
È progettata per permetterti di lavorare per **contesti puliti**: invece di tenere una sola chat lunghissima che si degrada nel tempo, puoi aprire una nuova chat dedicata a una singola task (es. un nuovo livello, un boss, rifinitura sprite o audio) allegando/riferendo solo i documenti di cui hai bisogno.

---

## Indice dei documenti

1. **[01-GAME-DESIGN.md](01-GAME-DESIGN.md)** — Visione creativa, trama, protagonisti (*Matteo* e *Gloria*), struttura degli 8 mondi, collezionabili ed elenco dei punti `[TODO_PERSONALIZE]` da personalizzare con i vostri ricordi reali.
2. **[02-ARCHITECTURE-AND-ENGINE.md](02-ARCHITECTURE-AND-ENGINE.md)** — Analisi tecnica di ciò che è stato implementato, valutazione del motore grafico (**Phaser 3 + TypeScript + Vite** vs alternative), mappa dei moduli in `src/` ed eventi su `EventBus`.
3. **[03-GRAPHICS-AND-ART-PIPELINE.md](03-GRAPHICS-AND-ART-PIPELINE.md)** — Pipeline grafica 16-bit HD (`960x540`, `32x32` tile, `48x48` sprite), spiegazione di come convivono pixel art nitida (`NEAREST`) e testi/UI anti-aliased ad alta definizione, e guida per modificare gli asset con **Aseprite** e **Tiled**.
5. **[05-ART-UPGRADE-PLAN.md](05-ART-UPGRADE-PLAN.md)** — Piano di upgrade grafico (art bible, pilot, rendering).
6. **[06-GAMEPLAY-DYNAMICS.md](06-GAMEPLAY-DYNAMICS.md)** — Abilità sbloccabili, catalogo nemici, dinamiche e ordine di implementazione.
4. **[04-ROADMAP-AND-STATUS.md](04-ROADMAP-AND-STATUS.md)** — Stato avanzamento Fasi 1–5 e pacchetti di lavoro atomici pronti per essere assegnati a sessioni di chat separate.

---

## Come lavorare con contesti puliti (Workflow consigliato)

Ogni volta che inizi una nuova funzionalità o un nuovo mondo:
1. Scegli un **unico obiettivo atomico** da [04-ROADMAP-AND-STATUS.md](04-ROADMAP-AND-STATUS.md) (es. *"Livello 1-2: Streaming Nights"* oppure *"Sistema Inventario Souvenir"*).
2. Apri una **nuova chat** nel workspace `/Users/vettraino/Progetti/RD/GMG`.
3. Incolla il prompt template qui sotto adattando solo la sezione `Obiettivo della sessione`.
4. Al termine della sessione, aggiorna `docs/04-ROADMAP-AND-STATUS.md` (e gli eventuali segnaposti completati in `docs/01-GAME-DESIGN.md`) così la sessione successiva partirà sempre allineata.

### Template Prompt per nuova sessione

```text
Stiamo sviluppando "Our Journey – Two Players, One Story" in `/Users/vettraino/Progetti/RD/GMG`.
Leggi questi file di contesto prima di iniziare:
- `docs/README.md`
- `docs/02-ARCHITECTURE-AND-ENGINE.md`
- `docs/04-ROADMAP-AND-STATUS.md`

Obiettivo di questa sessione:
[Scrivi qui il singolo task: es. "Implementa il Livello 1-2 (Streaming Nights) seguendo la struttura data-driven di src/data/levels/world1_level1.ts"]

Vincoli:
- Mantieni architettura modulare e data-driven (zero duplicazione tra livelli).
- Risoluzione interna 960x540, griglia tile 32x32, sprite 48x48.
- Al termine esegui `npm test` e `npm run build` e aggiorna `docs/04-ROADMAP-AND-STATUS.md`.
```
