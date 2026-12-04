// Contrôle de santé utilisé par le déploiement (bascule et retour arrière).
export const dynamic = 'force-dynamic';

export function GET(): Response {
  return Response.json({ status: 'ok' });
}
