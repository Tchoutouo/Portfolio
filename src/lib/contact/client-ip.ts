/**
 * Adresse IP du visiteur. Caddy, seul proxy de confiance, ignore l'en-tête X-Forwarded-For
 * envoyé par le client et pose le sien : on garde la dernière valeur, qu'un client ne peut
 * pas choisir même si une valeur forgée arrivait devant.
 */
export function clientIp(headers: Headers): string {
  const values = (headers.get('x-forwarded-for') ?? '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  return values.at(-1) ?? 'unknown';
}
