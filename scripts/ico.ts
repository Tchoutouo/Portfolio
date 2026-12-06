// Assemblage d'un fichier ICO dont les images sont des PNG, forme que lisent tous les navigateurs
// actuels : un en-tête de 6 octets, une entrée de 16 octets par image, puis les PNG à la suite.

const HEADER_BYTES = 6;
const ENTRY_BYTES = 16;

export function icoFromPngs(images: { size: number; png: Buffer }[]): Buffer {
  const header = Buffer.alloc(HEADER_BYTES);
  header.writeUInt16LE(1, 2); // type : icône (les octets 0 et 1 sont réservés, à 0)
  header.writeUInt16LE(images.length, 4);
  let offset = HEADER_BYTES + ENTRY_BYTES * images.length;
  const entries = images.map(({ size, png }) => {
    const entry = Buffer.alloc(ENTRY_BYTES);
    // Largeur et hauteur sur un octet : 256 s'écrit 0 ; au-delà, writeUInt8 refuse la valeur.
    const side = size === 256 ? 0 : size;
    entry.writeUInt8(side, 0);
    entry.writeUInt8(side, 1);
    // Octets 2 et 3 : taille de palette et réservé, à 0.
    entry.writeUInt16LE(1, 4); // plans
    entry.writeUInt16LE(32, 6); // bits par pixel
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += png.length;
    return entry;
  });
  return Buffer.concat([header, ...entries, ...images.map(({ png }) => png)]);
}
