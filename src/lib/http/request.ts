/** Lecture prudente des requêtes entrantes, commune aux routes de l'API. */

/** Lit le corps sans dépasser `limit` octets ; null au-delà. */
export async function readBody(request: Request, limit: number): Promise<string | null> {
  if (!request.body) return '';
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel().catch(() => undefined);
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

/** Un Origin présent et lisible doit désigner l'hôte qui reçoit la requête. */
export function crossOrigin(headers: Headers): boolean {
  const origin = headers.get('origin');
  const host = headers.get('host');
  if (!origin || origin === 'null' || !host) return false;
  try {
    return new URL(origin).host !== host;
  } catch {
    return true;
  }
}
