import { describe, expect, it } from 'vitest';
import { CONTACT_LIMITS, readContactErrors, validateContact } from '@/lib/contact/validate';

const valid = {
  name: 'Ada Lovelace',
  mail: 'ada@example.com',
  subj: 'dev',
  msg: 'Bonjour, un projet à discuter.',
  ok: true,
  locale: 'fr',
};

describe('validateContact', () => {
  it('un envoi vide signale les quatre champs obligatoires', () => {
    expect(validateContact({})).toEqual({
      ok: false,
      errors: { name: 'errName', mail: 'errMail', msg: 'errMsg', ok: 'errOk' },
    });
  });

  it('une entrée qui n’est pas un objet vaut un envoi vide', () => {
    expect(validateContact(null)).toEqual(validateContact({}));
    expect(validateContact('bonjour')).toEqual(validateContact({}));
  });

  it('accepte un message complet et retire les espaces autour des textes', () => {
    expect(validateContact({ ...valid, name: '  Ada Lovelace ', mail: ' ada@example.com ', msg: ' Bonjour, un projet à discuter.\n' })).toEqual({
      ok: true,
      data: valid,
    });
  });

  it('un nom fait d’espaces est vide', () => {
    expect(validateContact({ ...valid, name: '   ' })).toEqual({ ok: false, errors: { name: 'errName' } });
  });

  it('le message fait de 10 à 500 caractères, espaces autour exclus', () => {
    expect(validateContact({ ...valid, msg: 'x'.repeat(9) })).toEqual({ ok: false, errors: { msg: 'errMsg' } });
    expect(validateContact({ ...valid, msg: 'x'.repeat(10) }).ok).toBe(true);
    expect(validateContact({ ...valid, msg: 'x'.repeat(500) }).ok).toBe(true);
    expect(validateContact({ ...valid, msg: 'x'.repeat(501) })).toEqual({ ok: false, errors: { msg: 'errMsg' } });
    expect(validateContact({ ...valid, msg: `   ${'x'.repeat(9)}   ` })).toEqual({ ok: false, errors: { msg: 'errMsg' } });
  });

  it('l’e-mail a la forme nom@domaine.extension', () => {
    expect(validateContact({ ...valid, mail: 'a@b' })).toEqual({ ok: false, errors: { mail: 'errMail' } });
    expect(validateContact({ ...valid, mail: 'a b@c.co' })).toEqual({ ok: false, errors: { mail: 'errMail' } });
    expect(validateContact({ ...valid, mail: 'a@b.co' }).ok).toBe(true);
    expect(validateContact({ ...valid, mail: 'ada.lovelace+tag@example.co.uk' }).ok).toBe(true);
  });

  it('refuse les caractères qui changeraient le sens d’un en-tête d’e-mail', () => {
    for (const mail of ['a,b@c.co', 'x<y@z.co', 'a"b@c.co', 'a;b@c.co', 'a@b.co>', 'a(b)@c.co', 'a\\b@c.co']) {
      expect(validateContact({ ...valid, mail })).toEqual({ ok: false, errors: { mail: 'errMail' } });
    }
  });

  it('borne le nom et l’e-mail, champs que le navigateur limite déjà', () => {
    const domain = '@example.com';
    expect(validateContact({ ...valid, name: 'x'.repeat(CONTACT_LIMITS.name) }).ok).toBe(true);
    expect(validateContact({ ...valid, name: 'x'.repeat(CONTACT_LIMITS.name + 1) })).toEqual({ ok: false, errors: { name: 'errName' } });
    expect(validateContact({ ...valid, mail: 'x'.repeat(CONTACT_LIMITS.mail - domain.length) + domain }).ok).toBe(true);
    expect(validateContact({ ...valid, mail: 'x'.repeat(CONTACT_LIMITS.mail + 1 - domain.length) + domain })).toEqual({
      ok: false,
      errors: { mail: 'errMail' },
    });
  });

  it('une adresse géante est refusée sans essayer le motif (pas de retour arrière quadratique)', () => {
    const start = performance.now();
    const result = validateContact({ ...valid, mail: `a@${'.'.repeat(200_000)}@` });
    expect(result).toEqual({ ok: false, errors: { mail: 'errMail' } });
    expect(performance.now() - start).toBeLessThan(200);
  });

  it('le consentement doit valoir true', () => {
    expect(validateContact({ ...valid, ok: false })).toEqual({ ok: false, errors: { ok: 'errOk' } });
    expect(validateContact({ ...valid, ok: 'true' })).toEqual({ ok: false, errors: { ok: 'errOk' } });
  });

  it('les champs doivent être des textes', () => {
    expect(validateContact({ ...valid, name: 42, msg: ['x'.repeat(12)] })).toEqual({
      ok: false,
      errors: { name: 'errName', msg: 'errMsg' },
    });
  });

  it('le sujet est l’un des six de la liste, ou vide', () => {
    for (const subj of ['', 'poste', 'dev', 'ia', 'recherche', 'formation', 'autre']) {
      expect(validateContact({ ...valid, subj })).toEqual({ ok: true, data: { ...valid, subj } });
    }
    const withoutSubject: Partial<typeof valid> = { ...valid };
    delete withoutSubject.subj;
    expect(validateContact(withoutSubject)).toEqual({ ok: true, data: { ...valid, subj: '' } });
    // Un sujet inconnu ne vient que d'une requête forgée : il est ignoré, pas signalé.
    expect(validateContact({ ...valid, subj: 'pirate' })).toEqual({ ok: true, data: { ...valid, subj: '' } });
  });

  it('garde la langue de la page (fr ou en), le français sinon', () => {
    expect(validateContact({ ...valid, locale: 'en' })).toEqual({ ok: true, data: { ...valid, locale: 'en' } });
    expect(validateContact({ ...valid, locale: 'de' })).toEqual({ ok: true, data: { ...valid, locale: 'fr' } });
  });
});

describe('readContactErrors (réponse 400 du serveur)', () => {
  it('garde les champs connus, chacun avec son propre message', () => {
    expect(readContactErrors({ mail: 'errMail', pirate: 'errName', msg: 'inconnue' })).toEqual({ mail: 'errMail', msg: 'errMsg' });
  });

  it('une réponse sans objet ne signale rien', () => {
    expect(readContactErrors(null)).toEqual({});
    expect(readContactErrors('errName')).toEqual({});
    expect(readContactErrors(['name'])).toEqual({});
  });
});
