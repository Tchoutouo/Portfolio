/**
 * Questions par visiteur et par jour (jour UTC). Un visiteur a plusieurs clés : son adresse IP
 * hachée et son cookie. Il est refusé dès que l'une d'elles a atteint la limite. Une question
 * refusée n'est pas comptée.
 *
 * Les compteurs vivent en mémoire. Au-delà de `maxKeys`, les clés les moins récentes sont oubliées.
 */

const DAY_MS = 86_400_000;

export function createDailyLimiter({ limit, maxKeys = 10_000 }: { limit: number; maxKeys?: number }): {
  allow(keys: string[], now?: number): boolean;
} {
  const counts = new Map<string, { day: number; count: number }>();

  return {
    allow(keys, now = Date.now()) {
      const day = Math.floor(now / DAY_MS);
      const used = (key: string) => {
        const entry = counts.get(key);
        return entry && entry.day === day ? entry.count : 0;
      };
      if (keys.some((key) => used(key) >= limit)) return false;
      for (const key of keys) {
        const count = used(key) + 1;
        counts.delete(key);
        counts.set(key, { day, count });
      }
      while (counts.size > maxKeys) {
        const oldest = counts.keys().next().value;
        if (oldest === undefined) break;
        counts.delete(oldest);
      }
      return true;
    },
  };
}
