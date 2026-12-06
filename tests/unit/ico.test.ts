import { describe, expect, it } from 'vitest';
import { icoFromPngs } from '../../scripts/ico';

describe('assemblage d’un fichier ICO à partir de PNG', () => {
  const png16 = Buffer.from('faux-png-16');
  const png32 = Buffer.from('faux-png-32, un peu plus long');
  const ico = icoFromPngs([
    { size: 16, png: png16 },
    { size: 32, png: png32 },
  ]);

  it('en-tête : type icône, deux images', () => {
    expect([...ico.subarray(0, 6)]).toEqual([0, 0, 1, 0, 2, 0]);
  });

  it('première entrée : 16 × 16, 32 bits par pixel, taille et position de ses données', () => {
    const entry = ico.subarray(6, 22);
    expect(entry[0]).toBe(16);
    expect(entry[1]).toBe(16);
    expect(entry.readUInt16LE(4)).toBe(1);
    expect(entry.readUInt16LE(6)).toBe(32);
    expect(entry.readUInt32LE(8)).toBe(png16.length);
    expect(entry.readUInt32LE(12)).toBe(6 + 2 * 16);
  });

  it('le second PNG est recopié tel quel à la position annoncée, en fin de fichier', () => {
    const entry = ico.subarray(22, 38);
    const offset = entry.readUInt32LE(12);
    expect(offset).toBe(6 + 2 * 16 + png16.length);
    expect(ico.subarray(offset, offset + entry.readUInt32LE(8)).equals(png32)).toBe(true);
    expect(ico.length).toBe(offset + png32.length);
  });

  it('une image de 256 px s’annonce par un octet de taille à 0', () => {
    const big = icoFromPngs([{ size: 256, png: Buffer.from('x') }]);
    expect([big[6], big[7]]).toEqual([0, 0]);
  });
});
