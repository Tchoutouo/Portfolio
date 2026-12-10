import { describe, expect, it, vi } from 'vitest';
import { clientIp } from '@/lib/contact/client-ip';
import { readContactConfig } from '@/lib/contact/config';
import { createRateLimiter } from '@/lib/contact/rate-limit';
import { verifyTurnstile } from '@/lib/contact/turnstile';

const SMTP = { SMTP_HOST: 'smtp.gmail.com', SMTP_USER: 'moi@gmail.com', SMTP_PASS: 'secret-de-test' };

describe('readContactConfig', () => {
  it('sans rien : pas de SMTP, destinataire = adresse du profil, pas de Turnstile', () => {
    expect(readContactConfig({}, '')).toEqual({ smtp: null, to: 'yvantchoutouo13@gmail.com', turnstile: null });
  });

  it('SMTP complet : port 465 chiffré, expéditeur = utilisateur', () => {
    expect(readContactConfig(SMTP, '').smtp).toEqual({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      user: 'moi@gmail.com',
      pass: 'secret-de-test',
      from: { name: 'Yvan Tchoutouo', address: 'moi@gmail.com' },
    });
  });

  it('port 587 : STARTTLS ; SMTP_FROM et CONTACT_TO respectés', () => {
    const config = readContactConfig(
      { ...SMTP, SMTP_PORT: '587', SMTP_FROM: 'contact@yvaltt.com', CONTACT_TO: 'boite@example.com' },
      '',
    );
    expect(config.smtp).toMatchObject({ port: 587, secure: false, from: { name: 'Yvan Tchoutouo', address: 'contact@yvaltt.com' } });
    expect(config.to).toBe('boite@example.com');
  });

  it('SMTP_FROM « Nom <adresse> » : le nom et l’adresse de l’expéditeur', () => {
    const from = (value: string) => readContactConfig({ ...SMTP, SMTP_FROM: value }, '').smtp?.from;
    expect(from('YVALTT <yvantchoutouo13@gmail.com>')).toEqual({ name: 'YVALTT', address: 'yvantchoutouo13@gmail.com' });
    expect(from('"YVALTT" <contact@yvaltt.com>')).toEqual({ name: 'YVALTT', address: 'contact@yvaltt.com' });
    expect(from('<contact@yvaltt.com>')).toEqual({ name: 'Yvan Tchoutouo', address: 'contact@yvaltt.com' });
  });

  it('SMTP_FROM sans adresse : un nom seul, envoyé depuis SMTP_USER', () => {
    expect(readContactConfig({ ...SMTP, SMTP_FROM: 'YVALTT' }, '').smtp?.from).toEqual({ name: 'YVALTT', address: 'moi@gmail.com' });
  });

  it('port illisible : 465', () => {
    expect(readContactConfig({ ...SMTP, SMTP_PORT: 'abc' }, '').smtp).toMatchObject({ port: 465, secure: true });
  });

  it('sans mot de passe (ou sans hôte, ou sans utilisateur) : pas de SMTP', () => {
    expect(readContactConfig({ ...SMTP, SMTP_PASS: '' }, '').smtp).toBeNull();
    expect(readContactConfig({ ...SMTP, SMTP_HOST: undefined }, '').smtp).toBeNull();
    expect(readContactConfig({ ...SMTP, SMTP_USER: ' ' }, '').smtp).toBeNull();
  });

  it('Turnstile seulement avec les deux clés', () => {
    expect(readContactConfig({ TURNSTILE_SECRET_KEY: 's' }, '').turnstile).toBeNull();
    expect(readContactConfig({}, 'site').turnstile).toBeNull();
    expect(readContactConfig({ TURNSTILE_SECRET_KEY: 's' }, 'site').turnstile).toEqual({ siteKey: 'site', secret: 's' });
  });
});

describe('clientIp', () => {
  const headers = (value?: string) => new Headers(value === undefined ? {} : { 'x-forwarded-for': value });

  it('garde la dernière valeur, celle que pose Caddy', () => {
    expect(clientIp(headers('1.2.3.4, 5.6.7.8'))).toBe('5.6.7.8');
  });

  it('retire les espaces', () => {
    expect(clientIp(headers(' 9.9.9.9 '))).toBe('9.9.9.9');
  });

  it('sans en-tête, ou vide : unknown', () => {
    expect(clientIp(headers())).toBe('unknown');
    expect(clientIp(headers(' , '))).toBe('unknown');
  });
});

describe('createRateLimiter', () => {
  const HOUR = 3_600_000;
  const t0 = 1_000_000;

  it('5 envois par heure, le 6e est refusé', () => {
    const limiter = createRateLimiter({ limit: 5, windowMs: HOUR });
    for (let i = 0; i < 5; i += 1) expect(limiter.hit('ip', t0 + i)).toBe(true);
    expect(limiter.hit('ip', t0 + 10)).toBe(false);
  });

  it('une heure après, de nouveau accepté ; un refus ne compte pas', () => {
    const limiter = createRateLimiter({ limit: 5, windowMs: HOUR });
    for (let i = 0; i < 5; i += 1) limiter.hit('ip', t0);
    expect(limiter.hit('ip', t0 + HOUR / 2)).toBe(false);
    expect(limiter.hit('ip', t0 + HOUR + 1)).toBe(true);
  });

  it('deux clés ne se gênent pas', () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: HOUR });
    expect(limiter.hit('a', t0)).toBe(true);
    expect(limiter.hit('b', t0)).toBe(true);
    expect(limiter.hit('a', t0)).toBe(false);
  });

  it('au-delà de maxKeys, la clé la plus anciennement utilisée est oubliée', () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: HOUR, maxKeys: 2 });
    expect(limiter.hit('a', 1)).toBe(true);
    expect(limiter.hit('b', 2)).toBe(true);
    expect(limiter.hit('c', 3)).toBe(true); // « a » est oubliée
    expect(limiter.hit('a', 4)).toBe(true); // « b » est oubliée à son tour
    expect(limiter.hit('c', 5)).toBe(false);
  });
});

describe('verifyTurnstile', () => {
  const input = { token: 'jeton', ip: '1.2.3.4', secret: 'cle' };
  type FetchLike = (url: string, init: RequestInit) => Promise<Response>;
  const reply = (body: unknown, status = 200) =>
    vi.fn<FetchLike>(async () => new Response(JSON.stringify(body), { status }));

  it('success: true → true', async () => {
    expect(await verifyTurnstile(input, reply({ success: true }))).toBe(true);
  });

  it('success: false, ou réponse HTTP en erreur → false', async () => {
    expect(await verifyTurnstile(input, reply({ success: false }))).toBe(false);
    expect(await verifyTurnstile(input, reply({ success: true }, 500))).toBe(false);
  });

  it('réseau en échec → false', async () => {
    const fail = vi.fn<FetchLike>(async () => {
      throw new Error('réseau');
    });
    expect(await verifyTurnstile(input, fail)).toBe(false);
  });

  it('jeton vide → false, sans aucun appel', async () => {
    const fetchImpl = reply({ success: true });
    expect(await verifyTurnstile({ ...input, token: '' }, fetchImpl)).toBe(false);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('envoie secret, response et remoteip à siteverify', async () => {
    const fetchImpl = reply({ success: true });
    await verifyTurnstile(input, fetchImpl);
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe('https://challenges.cloudflare.com/turnstile/v0/siteverify');
    expect(init.method).toBe('POST');
    const body = new URLSearchParams(String(init.body));
    expect(Object.fromEntries(body)).toEqual({ secret: 'cle', response: 'jeton', remoteip: '1.2.3.4' });
  });

  it('IP inconnue : pas de remoteip', async () => {
    const fetchImpl = reply({ success: true });
    await verifyTurnstile({ ...input, ip: 'unknown' }, fetchImpl);
    expect(new URLSearchParams(String(fetchImpl.mock.calls[0][1].body)).has('remoteip')).toBe(false);
  });
});
