// Limite d'envois par clé (l'IP du visiteur), en mémoire du conteneur : elle repart à zéro à
// chaque redémarrage, ce qui suffit pour un formulaire de contact.

export type RateLimiter = {
  /** Enregistre un envoi et renvoie true, ou renvoie false sans rien enregistrer si la limite est atteinte. */
  hit(key: string, now?: number): boolean;
};

export function createRateLimiter({
  limit,
  windowMs,
  maxKeys = 10_000,
}: {
  limit: number;
  windowMs: number;
  /** Nombre de clés suivies au plus : au-delà, la moins récemment utilisée est oubliée. */
  maxKeys?: number;
}): RateLimiter {
  const hits = new Map<string, number[]>();
  return {
    hit(key, now = Date.now()) {
      const recent = (hits.get(key) ?? []).filter((time) => now - time < windowMs);
      if (recent.length >= limit) {
        hits.set(key, recent);
        return false;
      }
      recent.push(now);
      // Réinsérée en dernier : l'ordre de la Map est celui de la dernière utilisation.
      hits.delete(key);
      hits.set(key, recent);
      while (hits.size > maxKeys) {
        const oldest = hits.keys().next().value;
        if (oldest === undefined) break;
        hits.delete(oldest);
      }
      return true;
    },
  };
}
