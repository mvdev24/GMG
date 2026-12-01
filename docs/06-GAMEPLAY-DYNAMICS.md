# 06 — Dinamiche di Gioco (bozza di design da validare)

Principio: ogni mondo introduce **una nuova abilità o meccanica**, la usa in modo semplice, poi la mette alla prova (stile Metroidvania-lite + Mario). Le abilità tornano nei mondi successivi per backtracking e segreti.

## 1. Abilità dei personaggi (sbloccate per tappe narrative)

| Mondo | Matteo — Explorer | Gloria — Strategist |
|---|---|---|
| 1 Beginning | Impulso Esploratore (già presente) | Connessione Strategica (già presente) |
| 2 First Escape (Toscana) | **Doppio salto** (zaino/ali di vento) | **Mappa tattica**: rivela per 3s traiettorie nemici e trappole |
| 3 Building Our World | **Piccone/Martello**: rompe blocchi fragili | **Costruzione**: piazza un blocco/piattaforma temporanea |
| 4 Europe | **Scivolata/Dash** (bici/tram) | **Gancio/Corda** per oscillare |
| 5 Mountains | **Scalata muri** (picozza) | **Pattini/Sci**: scivolata veloce su pendii e ghiaccio |
| 6 Japan | **Wall-jump + dash aereo** | **Aquilone/planata** |
| 7 Faraway | **Nuoto/immersione** | **Teletrasporto breve** tra portali mappa |
| 8 Scotland | **Combo condivise** | **Combo condivise** |

**Abilità cooperative** (il cuore tematico "Two Players, One Story"):
- *Lancio a due*: uno dei due lancia l'altro su piattaforme alte.
- *Ponte vivente / Staffetta*: uno attiva un meccanismo, l'altro attraversa nel tempo limite.
- *Legame*: i personaggi sono collegati da una "corda di luce" a distanza massima; usabile come fionda/ponte.
- *Switch istantaneo con compagno-IA*: il personaggio non attivo segue e può essere chiamato.

## 2. Catalogo nemici (non solo "salta sopra")

| Archetipo | Comportamento | Counter | Esempio tematico |
|---|---|---|---|
| **Camminatore** | Pattuglia | Stomp | Signal Bug (esiste) |
| **Guscio** (tipo Koopa) | Stomp → entra in guscio; calciato scivola e colpisce altri nemici | Stomp, calcio, evitare | Mondo 2: tartaruga/riccio, Mondo 4: bici abbandonate |
| **Lanciatore** | Lancia proiettili ad arco | Scudo di tempo, schivata, stomp da sopra | Mondo 3: operaio che tira mattoni |
| **Sputatore/Torretta** | Fissa, spara in linea (a intervalli) | Timing, copertura | Mondo 6: lanterne/sputafuoco |
| **Volante a tuffo** | Pattuglia aerea poi si tuffa | Stomp a mezz'aria | Lag Drone (evoluzione), gabbiani Mondo 4 |
| **Spinoso** | Non schiacciabile | Oggetto lanciato/abilità | Cinghiali/ricci |
| **Inseguitore** | Segue il giocatore se visto | Fuga, trappola ambientale | Mondo 5: valanghe/lupi |
| **Scudato** | Frontale invulnerabile | Aggirare, saltare sopra, abilità | Mondo 7 |
| **Mini-boss/Boss** | Pattern a fasi, richiede abilità di entrambi | Cooperazione | Ogni fine mondo |

Boss = **situazioni reali della coppia reinterpretate** (da raccogliere insieme, non inventare).

## 3. Altre dinamiche (ispirazioni: Mario, Celeste, Hollow Knight, Kirby, Rayman, It Takes Two)
- **Power-up temporanei**: fungo ricordo (+HP), stella scudo, fiore-lancio proiettili.
- **Oggetti trasportabili**: chiavi, casse, gusci; interruttori a peso.
- **Puzzle ambientali**: leve, pressione, ghiaccio scivoloso, acqua, vento, piattaforme a tempo.
- **Segreti**: 3 Souvenir per livello, stanze bonus, livelli nascosti sulla mappa.
- **Sfide a tempo/medaglie** e **Ghost run** (rigiocare battendo il proprio tempo).
- **Checkpoint con ricordo**: breve vignetta/dialogo personalizzato.
- **Mappa dei mondi viva**: percorsi alternativi sbloccati con abilità (backtracking).
- **Collezionabili narrativi**: Album dei ricordi con foto *pixel art* e frasi.
- **Modalità co-op locale a due giocatori** (opzionale, due telefoni/stesso schermo): da valutare in fase 5.
- **Accessibilità regalo**: modalità "easy" con più HP/checkpoint, perché Gloria si diverta senza frustrazione.

## 4. Impatto tecnico (da pianificare)
- `AbilitySystem` data-driven (`src/data/abilities.ts`, sblocco in `SaveSystem`, UI selezione).
- `EnemyBehavior` a componenti/strategie (patrol, shell, thrower, turret, dive, chase) al posto di `Enemy` monolitico.
- `Projectile` pool + `Hazard` generici; `Carryable`; `Switch/Door/Timer` per puzzle.
- Boss framework a macchina a stati finiti.
- Estendere schema `GameSaveData` (abilità sbloccate, collezionabili) con versionamento/migrazione.

## 5. Ordine di implementazione proposto
1. **GP-1 Fondamenta combat**: refactor nemici a strategie + Guscio + Lanciatore + Torretta nel livello 1-1 (test automatici).
2. **GP-2 AbilitySystem + sblocco** e prima nuova abilità (doppio salto Matteo / mappa tattica Gloria).
3. **GP-3 Abilità cooperative** (lancio a due, corda di luce) + puzzle co-op nel 1-2.
4. **GP-4 Boss framework** + primo boss del Mondo 1.
5. **GP-5 Power-up e puzzle ambientali.**

## 6. Domande aperte
- Priorità: più "Mario puro" (azione) o più "puzzle co-op"?
- Difficoltà target (casual/media)?
- Co-op a due giocatori reali: sì/no/forse?
- Quali ricordi veri trasformare in nemici/boss (da raccogliere progressivamente)?
