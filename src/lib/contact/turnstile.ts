// Vérification d'un jeton Cloudflare Turnstile côté serveur.

const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

type FetchLike = (url: string, init: RequestInit) => Promise<Response>;

/** true seulement si Cloudflare confirme le jeton ; toute erreur (réseau, délai, réponse) vaut refus. */
export async function verifyTurnstile(
  { token, ip, secret }: { token: string; ip: string; secret: string },
  fetchImpl: FetchLike = fetch,
): Promise<boolean> {
  if (!token) return false;
  const body = new URLSearchParams({ secret, response: token });
  if (ip !== 'unknown') body.set('remoteip', ip);
  try {
    const response = await fetchImpl(SITEVERIFY, { method: 'POST', body, signal: AbortSignal.timeout(5000) });
    if (!response.ok) return false;
    const result: unknown = await response.json();
    return typeof result === 'object' && result !== null && (result as { success?: unknown }).success === true;
  } catch {
    return false;
  }
}
