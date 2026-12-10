import { describe, expect, it, vi } from 'vitest';
import type { ContactConfig } from '@/lib/contact/config';
import { createContactHandler, type ContactDeps } from '@/lib/contact/handler';
import { ContactSendError } from '@/lib/contact/mailer';

const SMTP = { host: 'smtp.example.com', port: 465, secure: true, user: 'u@example.com', pass: 'p', from: { name: 'Yvan Tchoutouo', address: 'u@example.com' } };
const CONFIGURED: ContactConfig = { smtp: SMTP, to: 'yvan@example.com', turnstile: null };
const WITH_TURNSTILE: ContactConfig = { ...CONFIGURED, turnstile: { siteKey: 'site', secret: 'secret' } };
const IP = '203.0.113.7';

const VALID = { name: ' Ada Lovelace ', mail: 'ada@example.com', subj: 'dev', msg: 'Bonjour, un projet à discuter.', ok: true, locale: 'fr' };
const VALID_FORM = {
  name: 'Ada Lovelace',
  mail: 'ada@example.com',
  subj: 'dev',
  msg: 'Bonjour, un projet à discuter.',
  ok: 'true',
  locale: 'fr',
  page: 'home',
  website: '',
};

/** `deps` : les fausses dépendances, à inspecter ; `overrides` en remplace certaines dans le handler. */
function setup(config: ContactConfig = CONFIGURED, overrides: Partial<ContactDeps> = {}) {
  const deps = {
    limiter: { hit: vi.fn<(key: string) => boolean>(() => true) },
    ackLimiter: { hit: vi.fn<(key: string) => boolean>(() => true) },
    verify: vi.fn<ContactDeps['verify']>(async () => true),
    send: vi.fn<ContactDeps['send']>(async () => ({ acknowledged: true })),
    log: vi.fn<ContactDeps['log']>(),
  };
  return { deps, handler: createContactHandler({ readConfig: () => config, ...deps, ...overrides }) };
}

const headersFor = (type: string, extra: Record<string, string>) => ({ 'content-type': type, 'x-forwarded-for': IP, ...extra });
const json = (body: unknown, extra: Record<string, string> = {}) =>
  new Request('http://localhost/api/contact', {
    method: 'POST',
    headers: headersFor('application/json', extra),
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
const form = (fields: Record<string, string>, extra: Record<string, string> = {}) =>
  new Request('http://localhost/api/contact', {
    method: 'POST',
    headers: headersFor('application/x-www-form-urlencoded', extra),
    body: new URLSearchParams(fields).toString(),
  });

describe('POST /api/contact — envoi', () => {
  it('envoyé : 200 { ok: true }, sans cache, avec les données validées', async () => {
    const { deps, handler } = setup();
    const response = await handler(json(VALID));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(deps.send).toHaveBeenCalledWith(
      { name: 'Ada Lovelace', mail: 'ada@example.com', subj: 'dev', msg: 'Bonjour, un projet à discuter.', ok: true, locale: 'fr' },
      { smtp: SMTP, to: 'yvan@example.com', legalEmail: 'yvantchoutouo13@gmail.com', siteUrl: 'https://yvaltt.com', acknowledge: true },
    );
    expect(deps.log).toHaveBeenCalledWith('sent');
  });

  it('plafond quotidien des accusés de réception atteint : la notification part seule, toujours 200', async () => {
    const { deps, handler } = setup(CONFIGURED, { ackLimiter: { hit: () => false } });
    const response = await handler(json(VALID));
    expect(response.status).toBe(200);
    expect(deps.send).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ acknowledge: false }));
    expect(deps.log).toHaveBeenCalledWith('sent_ack_limited');
  });

  it('le plafond des accusés n’est entamé que par un envoi qui part', async () => {
    const { deps, handler } = setup();
    await handler(json({ ...VALID, mail: 'x' }));
    await handler(json({ ...VALID, website: 'x' }));
    expect(deps.ackLimiter.hit).not.toHaveBeenCalled();
    await handler(json(VALID));
    expect(deps.ackLimiter.hit).toHaveBeenCalledTimes(1);
  });

  it('sans JavaScript : 303 vers la page d’origine, ancre #envoi-ok', async () => {
    const { handler } = setup();
    const cases: [Record<string, string>, string][] = [
      [{}, '/fr#envoi-ok'],
      [{ page: 'about' }, '/fr/a-propos#envoi-ok'],
      [{ page: 'about', locale: 'en' }, '/en/about#envoi-ok'],
      [{ locale: 'en' }, '/en#envoi-ok'],
      [{ ok: 'on', page: 'inconnue' }, '/fr#envoi-ok'],
    ];
    for (const [fields, location] of cases) {
      const response = await handler(form({ ...VALID_FORM, ...fields }));
      expect(response.status).toBe(303);
      expect(response.headers.get('location')).toBe(location);
    }
  });

  it('accusé de réception en échec : 200 quand même (la notification est partie)', async () => {
    const { deps, handler } = setup(CONFIGURED, { send: vi.fn(async () => ({ acknowledged: false })) });
    expect((await handler(json(VALID))).status).toBe(200);
    expect(deps.log).toHaveBeenCalledWith('sent_without_ack');
  });
});

describe('POST /api/contact — refus', () => {
  it('champs invalides : 400 { errors } ; sans JS : #envoi-invalide', async () => {
    const { deps, handler } = setup();
    const response = await handler(json({ ...VALID, mail: 'x' }));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ errors: { mail: 'errMail' } });
    const empty = await handler(form({ page: 'home', locale: 'fr' }));
    expect(empty.headers.get('location')).toBe('/fr#envoi-invalide');
    expect(deps.send).not.toHaveBeenCalled();
  });

  it('champ piège rempli : succès simulé, sans envoi ni comptage', async () => {
    const { deps, handler } = setup();
    const response = await handler(json({ ...VALID, website: 'https://spam.example' }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    const viaForm = await handler(form({ ...VALID_FORM, website: 'x' }));
    expect(viaForm.headers.get('location')).toBe('/fr#envoi-ok');
    expect(deps.send).not.toHaveBeenCalled();
    expect(deps.limiter.hit).not.toHaveBeenCalled();
    expect(deps.log).toHaveBeenCalledWith('honeypot');
  });

  it('SMTP absent : 503 ; sans JS : #envoi-indisponible ; la limite n’est pas entamée', async () => {
    const { deps, handler } = setup({ ...CONFIGURED, smtp: null });
    expect((await handler(json(VALID))).status).toBe(503);
    expect((await handler(form(VALID_FORM))).headers.get('location')).toBe('/fr#envoi-indisponible');
    expect(deps.limiter.hit).not.toHaveBeenCalled();
  });

  it('limite atteinte : 429 ; sans JS : #envoi-limite', async () => {
    const { deps, handler } = setup(CONFIGURED, { limiter: { hit: vi.fn(() => false) } });
    expect((await handler(json(VALID))).status).toBe(429);
    expect((await handler(form(VALID_FORM))).headers.get('location')).toBe('/fr#envoi-limite');
    expect(deps.send).not.toHaveBeenCalled();
  });

  it('la limite porte sur la dernière valeur de X-Forwarded-For', async () => {
    const { deps, handler } = setup();
    await handler(json(VALID, { 'x-forwarded-for': '1.2.3.4, 198.51.100.9' }));
    expect(deps.limiter.hit).toHaveBeenCalledWith('198.51.100.9');
  });

  it('Turnstile : vérifié seulement s’il est configuré, avec le jeton du bon champ', async () => {
    const without = setup();
    await without.handler(json({ ...VALID, turnstile: 'jeton' }));
    expect(without.deps.verify).not.toHaveBeenCalled();

    const withKeys = setup(WITH_TURNSTILE);
    await withKeys.handler(json({ ...VALID, turnstile: 'jeton-json' }));
    expect(withKeys.deps.verify).toHaveBeenLastCalledWith({ token: 'jeton-json', ip: IP, secret: 'secret' });
    await withKeys.handler(form({ ...VALID_FORM, 'cf-turnstile-response': 'jeton-form' }));
    expect(withKeys.deps.verify).toHaveBeenLastCalledWith({ token: 'jeton-form', ip: IP, secret: 'secret' });
  });

  it('Turnstile refusé : 403 ; sans JS : #envoi-indisponible', async () => {
    const { deps, handler } = setup(WITH_TURNSTILE, { verify: vi.fn(async () => false) });
    expect((await handler(json({ ...VALID, turnstile: 'faux' }))).status).toBe(403);
    expect((await handler(form(VALID_FORM))).headers.get('location')).toBe('/fr#envoi-indisponible');
    expect(deps.send).not.toHaveBeenCalled();
  });

  it('notification en échec : 502 sans aucun détail ; sans JS : #envoi-indisponible', async () => {
    const failure = new ContactSendError(Object.assign(new Error('535 Username and Password not accepted'), { code: 'EAUTH' }));
    const { deps, handler } = setup(CONFIGURED, { send: vi.fn(async () => Promise.reject(failure)) });
    const response = await handler(json(VALID));
    expect(response.status).toBe(502);
    expect(await response.text()).not.toMatch(/535|EAUTH|Password/);
    expect(deps.log).toHaveBeenCalledWith('smtp_error', 'EAUTH');
    expect((await handler(form(VALID_FORM))).headers.get('location')).toBe('/fr#envoi-indisponible');
  });

  it('corps de plus de 16 Ko : 413 ; sans JS : #envoi-indisponible', async () => {
    const { deps, handler } = setup();
    expect((await handler(json({ ...VALID, msg: 'x'.repeat(20_000) }))).status).toBe(413);
    expect((await handler(json(VALID, { 'content-length': '999999' }))).status).toBe(413);
    expect((await handler(form({ ...VALID_FORM, msg: 'x'.repeat(20_000) }))).headers.get('location')).toBe(
      '/fr#envoi-indisponible',
    );
    expect(deps.send).not.toHaveBeenCalled();
  });

  it('Origin d’un autre site : 403 ; même hôte, ou Origin absent : accepté', async () => {
    const { handler } = setup();
    expect((await handler(json(VALID, { origin: 'https://evil.example', host: 'yvaltt.com' }))).status).toBe(403);
    expect(
      (await handler(form(VALID_FORM, { origin: 'https://evil.example', host: 'yvaltt.com' }))).headers.get('location'),
    ).toBe('/fr#envoi-indisponible');
    expect((await handler(json(VALID, { origin: 'https://yvaltt.com', host: 'yvaltt.com' }))).status).toBe(200);
    expect((await handler(json(VALID))).status).toBe(200);
  });

  it('JSON illisible, ou ni JSON ni formulaire : 400 { errors: {} }', async () => {
    const { handler } = setup();
    const broken = await handler(json('{oups'));
    expect(broken.status).toBe(400);
    expect(await broken.json()).toEqual({ errors: {} });
    const plain = new Request('http://localhost/api/contact', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify(VALID) });
    expect((await handler(plain)).status).toBe(400);
    expect((await handler(json('[1, 2]'))).status).toBe(400);
  });

  it('le journal ne reçoit que des événements connus, sans donnée du visiteur', async () => {
    const events = new Set(['sent', 'sent_without_ack', 'sent_ack_limited', 'honeypot', 'invalid', 'smtp_missing', 'rate_limited', 'turnstile_refused', 'cross_origin', 'too_large', 'smtp_error', 'error']);
    const runs: [ContactConfig, Partial<ContactDeps>, Request][] = [
      [CONFIGURED, {}, json(VALID)],
      [CONFIGURED, {}, json({ ...VALID, website: 'x' })],
      [CONFIGURED, {}, json({ ...VALID, mail: 'x' })],
      [{ ...CONFIGURED, smtp: null }, {}, json(VALID)],
      [CONFIGURED, { limiter: { hit: () => false } }, json(VALID)],
      [WITH_TURNSTILE, { verify: async () => false }, json(VALID)],
      [CONFIGURED, { send: async () => Promise.reject(new ContactSendError(new Error('x'))) }, json(VALID)],
      [CONFIGURED, { send: async () => Promise.reject(new Error('bug')) }, json(VALID)],
    ];
    for (const [config, overrides, request] of runs) {
      const { deps, handler } = setup(config, overrides);
      await handler(request);
      for (const [event, detail] of deps.log.mock.calls) {
        expect(events.has(event)).toBe(true);
        expect(`${event} ${detail ?? ''}`).not.toMatch(/Ada|ada@example\.com|203\.0\.113\.7|Bonjour/);
      }
    }
  });
});
