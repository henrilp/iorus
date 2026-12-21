/**
 * Les teintes d'un villageois (peau, cheveux, tunique), sans Phaser : la carte et les portraits des dialogues
 * les partagent, pour qu'on reconnaisse sur son visage celui qu'on voit marcher.
 *
 * Elles viennent de `hash01`, jamais du hasard du moteur.
 */
import { hash01 } from './visualHash';

export const SKIN = [0xf1c9a5, 0xd9a07a, 0xae7451, 0x7a4e33] as const;
export const HAIR = [0x2b2420, 0x6b4a30, 0xb88a4a, 0xd2a95e, 0x8a3b26] as const;
export const TUNIC = [0x4f6d8f, 0x8f5a4f, 0x5f8a5a, 0x9a7d3a, 0x6f5a8a, 0x3f7d7d, 0xa0603a, 0x7a7a6a] as const;

export interface Look {
  tunic: number;
  skin: number;
  hair: number;
}

/** Teintes d'un villageois, tirées de son identifiant. */
export function villagerLook(id: number): Look {
  const pick = <T,>(list: readonly T[], salt: number) => list[Math.floor(hash01(id, salt) * list.length)]!;
  return { tunic: pick(TUNIC, 41), skin: pick(SKIN, 42), hair: pick(HAIR, 43) };
}
