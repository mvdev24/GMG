import type { CharacterId, CharacterStats } from './types';

export const CHARACTERS: Record<CharacterId, CharacterStats> = {
  matteo: {
    id: 'matteo',
    name: 'Matteo',
    title: 'The Explorer',
    signatureItem: 'Zaino da viaggio',
    abilityName: 'Impulso Esploratore',
    abilityDescription: 'Rivela passaggi segreti e blocchi nascosti nelle vicinanze.',
    accentColor: '#48a89f',
    accentHex: 0x48a89f,
    maxSpeed: 368,
    jumpVelocity: -692,
    airControlMultiplier: 1.0,
    abilityRadius: 230,
  },
  gloria: {
    id: 'gloria',
    name: 'Gloria',
    title: 'The Strategist',
    signatureItem: "Mappa dell'avventura",
    abilityName: 'Connessione Strategica',
    abilityDescription: 'Attiva terminali, meccanismi e ponti olografici con precisione.',
    accentColor: '#f57693',
    accentHex: 0xf57693,
    maxSpeed: 348,
    jumpVelocity: -704,
    airControlMultiplier: 1.18,
    abilityRadius: 230,
  },
};

export const CHARACTER_ORDER: CharacterId[] = ['matteo', 'gloria'];

export function getOtherCharacter(current: CharacterId): CharacterId {
  return current === 'matteo' ? 'gloria' : 'matteo';
}
