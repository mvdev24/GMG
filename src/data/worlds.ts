import type { WorldDefinition, WorldLevelSummary } from './types';

export const WORLDS: WorldDefinition[] = [
  {
    id: 1,
    slug: 'the-beginning',
    name: 'The Beginning',
    italianSubtitle: 'Covid, messaggi, streaming e i primi incontri',
    themeSummary:
      'Tetti notturni illuminati dalle finestre, chat sospese nel vuoto e serate in streaming a distanza.',
    enemyTheme: 'lockdown_tech',
    palette: {
      skyTop: '#0d0b1e',
      skyBottom: '#261e47',
      accent: '#49e2ff',
      nodeColor: 0x49e2ff,
    },
    mapPos: { x: 112, y: 356 },
    unlockedByDefault: true,
    levels: [
      {
        id: 'world1_level1',
        code: '1-1',
        name: 'Lockdown & Messages',
        subtitle: 'Messaggi nella notte e la prima Journey Star',
        implemented: true,
      },
      {
        id: 'world1_level2',
        code: '1-2',
        name: 'Streaming Nights',
        subtitle: 'Episodi insieme a distanza tra tetti e barre al neon',
        implemented: true,
      },
      {
        id: 'world1_level3',
        code: '1-3',
        name: 'First Steps Outside',
        subtitle: 'Verso il primo incontro dal vivo e la sfida contro il Blackout',
        implemented: true,
      },
    ],
  },
  {
    id: 2,
    slug: 'the-first-escape',
    name: 'The First Escape',
    italianSubtitle: 'Primo weekend insieme in Toscana',
    themeSummary: 'Colline dorate, cipressi al tramonto e borghi di pietra.',
    enemyTheme: 'tuscany_borgo',
    palette: {
      skyTop: '#2d1c36',
      skyBottom: '#d97b43',
      accent: '#ffd166',
      nodeColor: 0xffd166,
    },
    mapPos: { x: 224, y: 264 },
    unlockedByDefault: false,
    levels: [
      {
        id: 'world2_level1',
        code: '2-1',
        name: 'Tuscan Hills',
        subtitle: 'Colline dorate, ponti in legno e Doppio Salto di Matteo',
        implemented: true,
      },
      {
        id: 'world2_level2',
        code: '2-2',
        name: 'Sunset Borgo',
        subtitle: 'Tetti in terracotta, passaggi segreti e Mappa Tattica di Gloria',
        implemented: true,
      },
      {
        id: 'world2_level3',
        code: '2-3',
        name: 'Cypress Ridge & Boss',
        subtitle: 'Crinale dei cipressi e sfida contro la Sentinella del Borgo',
        implemented: true,
      },
    ],
  },
  {
    id: 3,
    slug: 'building-our-world',
    name: 'Building Our World',
    italianSubtitle: 'Acquisto e ristrutturazione di casa',
    themeSummary: 'Impalcature, progetti su carta, scatoloni e stanze che prendono vita.',
    enemyTheme: 'construction_site',
    palette: {
      skyTop: '#1e5c8a',
      skyBottom: '#f0a868',
      accent: '#ff9f43',
      nodeColor: 0xff9f43,
    },
    mapPos: { x: 336, y: 332 },
    unlockedByDefault: false,
    levels: [
      {
        id: 'world3_level1',
        code: '3-1',
        name: 'Blueprints & Bricks',
        subtitle: 'Mattoni fragili, impalcature e Martello da Cantiere di Matteo',
        implemented: true,
      },
      {
        id: 'world3_level2',
        code: '3-2',
        name: 'Moving Day',
        subtitle: 'Scatoloni del trasloco, P-Switch e Blocco Progetto di Gloria',
        implemented: true,
      },
      {
        id: 'world3_level3',
        code: '3-3',
        name: 'Home Sweet Boss',
        subtitle: 'Ultima salita sulla casa nuova e sfida contro il Capocantiere del Caos',
        implemented: true,
      },
    ],
  },
  {
    id: 4,
    slug: 'europe-adventures',
    name: 'Europe Adventures',
    italianSubtitle: 'Amsterdam, Paesi Bassi, Londra, Portogallo e Marche',
    themeSummary: 'Canali, ponti di mattoni, tram gialli e coste europee.',
    palette: {
      skyTop: '#16293d',
      skyBottom: '#4b86a8',
      accent: '#7bf1a8',
      nodeColor: 0x7bf1a8,
    },
    mapPos: { x: 448, y: 232 },
    unlockedByDefault: false,
    levels: [
      {
        id: 'world4_level1',
        code: '4-1',
        name: 'Canals & Bridges',
        subtitle: 'Amsterdam e Paesi Bassi (in arrivo)',
        implemented: false,
      },
    ],
  },
  {
    id: 5,
    slug: 'mountains-and-trails',
    name: 'Mountains & Trails',
    italianSubtitle: 'Sciate in montagna, trekking e Valle Maira',
    themeSummary: 'Creste innevate, sentieri alpini e rifugi sotto le stelle.',
    palette: {
      skyTop: '#152542',
      skyBottom: '#78b0d9',
      accent: '#e0fbfc',
      nodeColor: 0xe0fbfc,
    },
    mapPos: { x: 560, y: 316 },
    unlockedByDefault: false,
    levels: [
      {
        id: 'world5_level1',
        code: '5-1',
        name: 'Valle Maira Ridge',
        subtitle: 'Sentieri d’alta quota (in arrivo)',
        implemented: false,
      },
    ],
  },
  {
    id: 6,
    slug: 'japan-quest',
    name: 'Japan Quest',
    italianSubtitle: 'Mondo speciale dedicato al Giappone',
    themeSummary: 'Lanterns al neon, templi tra i ciliegi e treni ad alta velocità.',
    palette: {
      skyTop: '#241436',
      skyBottom: '#a63a68',
      accent: '#ff85b3',
      nodeColor: 0xff85b3,
    },
    mapPos: { x: 672, y: 216 },
    unlockedByDefault: false,
    levels: [
      {
        id: 'world6_level1',
        code: '6-1',
        name: 'Neon & Sakura',
        subtitle: 'Da Tokyo a Kyoto (in arrivo)',
        implemented: false,
      },
    ],
  },
  {
    id: 7,
    slug: 'faraway-worlds',
    name: 'Faraway Worlds',
    italianSubtitle: 'Polinesia, Perù e Marocco',
    themeSummary: 'Lagune turchesi, vette andine e dune del deserto.',
    palette: {
      skyTop: '#163847',
      skyBottom: '#3bb2b8',
      accent: '#ffe066',
      nodeColor: 0xffe066,
    },
    mapPos: { x: 772, y: 324 },
    unlockedByDefault: false,
    levels: [
      {
        id: 'world7_level1',
        code: '7-1',
        name: 'Lagoons, Peaks & Dunes',
        subtitle: 'Orizzonti lontani (in arrivo)',
        implemented: false,
      },
    ],
  },
  {
    id: 8,
    slug: 'scotland-and-beyond',
    name: 'Scotland & Beyond',
    italianSubtitle: 'Scozia e apertura verso le prossime avventure',
    themeSummary: 'Highlands verdi e nebbiose, castelli e nuovi viaggi da scrivere.',
    palette: {
      skyTop: '#17262e',
      skyBottom: '#436e66',
      accent: '#a2f5bf',
      nodeColor: 0xa2f5bf,
    },
    mapPos: { x: 864, y: 236 },
    unlockedByDefault: false,
    levels: [
      {
        id: 'world8_level1',
        code: '8-1',
        name: 'Highlands Horizon',
        subtitle: 'Il viaggio continua... (in arrivo)',
        implemented: false,
      },
    ],
  },
];

export function getWorldById(worldId: number): WorldDefinition | undefined {
  return WORLDS.find((w) => w.id === worldId);
}

export function getNextLevelInWorld(levelId: string): WorldLevelSummary | undefined {
  for (const world of WORLDS) {
    const idx = world.levels.findIndex((l) => l.id === levelId);
    if (idx !== -1 && idx + 1 < world.levels.length) {
      return world.levels[idx + 1];
    }
  }
  return undefined;
}
