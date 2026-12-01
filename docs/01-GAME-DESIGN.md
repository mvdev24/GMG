# 01 — Game Design Document (GDD)

## 1. Concept Generale
- **Titolo provvisorio**: *Our Journey – Two Players, One Story*
- **Genere**: Platform 2D a livelli, ispirato ai classici SNES / Super Mario
- **Direzione visiva**: Pixel art 16-bit HD originale (`32x32` tile, `48x48` sprite) combinata con interfaccia e testi nitidi ad alta leggibilità (`960x540`, Zero foto reali)
- **Piattaforma target**: Web App / PWA giocabile su Desktop (tastiera) e iPhone Safari (comandi touch integrati)
- **Lingua**: Testi e dialoghi in **italiano**; nomi di mondi e livelli in **inglese**

---

## 2. Protagonisti e Abilità

Definiti in `src/data/characters.ts`:

### Matteo — *The Explorer*
- **Oggetto caratteristico**: Zaino da viaggio
- **Abilità speciale (`[E]` / `ABILITÀ`)**: **Impulso Esploratore**
  - Emette un impulso radar (`abilityRadius: 230` px) che rivela e dissolve muri incrinati / passaggi segreti (`SecretZoneData`).
- **Profilo fisico**: Velocità massima superiore (`maxSpeed: 368`), salto scattante (`jumpVelocity: -692`).

### Gloria — *The Strategist*
- **Oggetto caratteristico**: Mappa dell’avventura
- **Abilità speciale (`[E]` / `ABILITÀ`)**: **Connessione Strategica**
  - Emette un impulso di sincronizzazione (`abilityRadius: 230` px) che attiva terminali e materializza ponti olografici (`MechanismData`).
- **Profilo fisico**: Maggiore controllo in aria (`airControlMultiplier: 1.18`) e salto leggermente più alto (`jumpVelocity: -704`).

> Il cambio personaggio è istantaneo (`TAB` su desktop, badge personaggio o tasto `CAMBIA` su touch) tramite `Player.swapCharacter()`.

---

## 3. I 8 Mondi della Storia (`src/data/worlds.ts`)

| # | Mondo | Tema & Ricordi | Stato attuale |
|---|---|---|---|
| **1** | **The Beginning** | Covid, messaggi, streaming, primi incontri | **Completo (1-1, 1-2, 1-3 + Boss Finale)** |
| **2** | **The First Escape** | Primo weekend insieme in Toscana | Sbloccabile completando 1-3 · Livelli Fase 4 |
| **3** | **Building Our World** | Acquisto e ristrutturazione di casa | Pianificato Fase 4 |
| **4** | **Europe Adventures** | Amsterdam, Paesi Bassi, Londra, Portogallo, Marche | Pianificato Fase 4 |
| **5** | **Mountains & Trails** | Sciate in montagna, trekking e Valle Maira | Pianificato Fase 4 |
| **6** | **Japan Quest** | Mondo speciale dedicato al Giappone | Pianificato Fase 4 |
| **7** | **Faraway Worlds** | Polinesia, Perù e Marocco | Pianificato Fase 4 |
| **8** | **Scotland & Beyond** | Scozia e apertura verso le prossime avventure | Pianificato Fase 4 |

---

## 4. Collezionabili e Nemici (Vertical Slice 1-1)

- **Journey Star**: obiettivo finale di ogni livello; sblocca il progresso e il mondo successivo.
- **Monete (`coin`)**: monete dorate rotanti + bonus (`+2`) quando si sconfigge un nemico dall’alto.
- **Souvenir (`souvenir`)**: oggetti narrativi unici per livello (3 nel Livello 1-1):
  1. `souvenir_streaming` — *Cuffie & Popcorn dello Streaming* (nella stanza segreta apribile con Matteo)
  2. `souvenir_message` — *Il Primo Messaggio Salvato* (raggiungibile con percorso alto dopo il ponte di Gloria)
  3. `souvenir_calendar` — *Calendario: Primo Giorno Liberi*
- **Cuori (`heart`)**: ripristinano `+1` HP (massimo `3` HP) o danno `+5` monete se la vita è già al massimo.
- **Nemici (`src/entities/Enemy.ts`)**:
  - `signal_bug`: pattuglia sulle piattaforme, schiacciabile stile Mario saltandoci sopra.
  - `lag_drone`: drone fluttuante con moto sinusoidale, anch’esso eliminabile con salto dall’alto.

---

## 5. Checklist Personalizzazioni da Raccogliere (`[TODO_PERSONALIZE]`)

Questi dettagli **non vanno inventati**: verranno inseriti man mano che ce li racconti tu.

- [ ] **Livello 1-1 — Primo messaggio**: frase/aneddoto reale per `souvenir_message` in `src/data/levels/world1_level1.ts`
- [ ] **Livello 1-1 — Primo incontro dal vivo**: luogo, data e ricordo per `souvenir_calendar` e per `outroDialogue`
- [ ] **Battute & episodi ricorrenti di coppia**: da integrare nei cartelli (`signposts`) e nei dialoghi dei prossimi livelli
- [ ] **Personaggi secondari / Boss reali**: ispirati ad aneddoti di casa o dei viaggi
- [ ] **Ricordi specifici per i Mondi 2–8**: Toscana, casa, Amsterdam/Londra/Portogallo/Marche, sci/Valle Maira, Giappone, Polinesia/Perù/Marocco, Scozia.
