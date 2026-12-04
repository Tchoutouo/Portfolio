import { expect, it } from 'vitest';
import { GET } from '@/app/api/health/route';

it('répond ok au contrôle de santé', async () => {
  const res = await GET();
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ status: 'ok' });
});
