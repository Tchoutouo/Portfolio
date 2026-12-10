import { describe, expect, it, vi } from 'vitest';
import { excerpt, renderAcknowledgment, renderNotification } from '@/lib/contact/emails';
import { ContactSendError, sendContactEmails, type MailMessage } from '@/lib/contact/mailer';
import type { ContactData } from '@/lib/contact/validate';

const base: ContactData = {
  name: 'Ada Lovelace',
  mail: 'ada@example.com',
  subj: 'dev',
  msg: 'Bonjour,\nje cherche quelqu’un pour un agent IA.',
  ok: true,
  locale: 'fr',
};
const SENT_AT = new Date('2026-12-05T16:02:00Z');
const options = { legalEmail: 'yvantchoutouo13@gmail.com', siteUrl: 'https://yvaltt.com' };

describe('renderNotification (pour Yvan, en français)', () => {
  it('objet : nom et sujet ; sans sujet, le nom seul', () => {
    expect(renderNotification(base, SENT_AT).subject).toBe(
      'Nouveau message de Ada Lovelace · Une mission de développement logiciel',
    );
    expect(renderNotification({ ...base, subj: '' }, SENT_AT).subject).toBe('Nouveau message de Ada Lovelace');
  });

  it('un nom sur plusieurs lignes tient sur une seule dans l’objet', () => {
    expect(renderNotification({ ...base, name: 'Ada\r\nBcc: x@y.z' }, SENT_AT).subject).toBe(
      'Nouveau message de Ada Bcc: x@y.z · Une mission de développement logiciel',
    );
  });

  it('le HTML échappe ce que saisit le visiteur ; le texte le garde intact', () => {
    const email = renderNotification({ ...base, name: '<script>x</script>', msg: 'a & b "c" <i>' }, SENT_AT);
    expect(email.html).not.toContain('<script>');
    expect(email.html).toContain('&lt;script&gt;x&lt;/script&gt;');
    expect(email.html).toContain('a &amp; b &quot;c&quot; &lt;i&gt;');
    expect(email.text).toContain('<script>x</script>');
    expect(email.text).toContain('a & b "c" <i>');
  });

  it('bouton de réponse, langue de la page et date à Hanoï', () => {
    const email = renderNotification({ ...base, locale: 'en' }, SENT_AT);
    expect(email.html).toContain('href="mailto:ada@example.com"');
    expect(email.html).toContain('Répondre à Ada Lovelace');
    expect(email.html).toMatch(/>Langue<\/td>\s*<td[^>]*>EN<\/td>/);
    expect(email.html).toContain('5 décembre 2026 à 23:02 (UTC+7)');
    expect(email.text).toContain('Langue : EN');
    expect(email.text).toContain('5 décembre 2026 à 23:02 (UTC+7)');
  });

  it('le message garde ses retours à la ligne : texte brut, et <br> dans le HTML', () => {
    const email = renderNotification(base, SENT_AT);
    expect(email.text).toContain('Bonjour,\nje cherche quelqu’un pour un agent IA.');
    expect(email.html).toContain('Bonjour,<br>je cherche quelqu’un pour un agent IA.');
  });
});

describe('renderAcknowledgment (pour le visiteur, dans sa langue)', () => {
  it('en français : objet, titre au prénom, sujet, liens localisés, adresse RGPD', () => {
    const email = renderAcknowledgment(base, options);
    expect(email.subject).toBe('Votre message à Yvan Tchoutouo est bien arrivé');
    expect(email.html).toContain('Merci Ada, votre message est bien arrivé.');
    expect(email.html).toContain('Sujet : Une mission de développement logiciel');
    expect(email.html).toContain('href="https://yvaltt.com/fr/projets"');
    expect(email.html).toContain('href="https://yvaltt.com/fr/recherche"');
    expect(email.html).toContain('droits RGPD : yvantchoutouo13@gmail.com.');
    expect(email.text).toContain('mes projets (https://yvaltt.com/fr/projets)');
    expect(email.text).toContain('Merci Ada, votre message est bien arrivé.');
  });

  it('en anglais : objet, titre, sujet et liens anglais', () => {
    const email = renderAcknowledgment({ ...base, locale: 'en' }, options);
    expect(email.subject).toBe('Your message to Yvan Tchoutouo has arrived');
    expect(email.html).toContain('Thank you Ada, your message has arrived.');
    expect(email.text).toContain('Subject: A software development project');
    expect(email.html).toContain('href="https://yvaltt.com/en/projects"');
    expect(email.html).toContain('href="https://yvaltt.com/en/research"');
  });

  it('sans sujet choisi : « sans sujet précisé »', () => {
    expect(renderAcknowledgment({ ...base, subj: '' }, options).text).toContain('Sujet : sans sujet précisé');
  });

  it('n’en reprend qu’un extrait, échappé', () => {
    const msg = `<b>${'abcdefghij '.repeat(36)}</b>`;
    const email = renderAcknowledgment({ ...base, msg }, options);
    expect(email.html).toContain('&lt;b&gt;abcdefghij');
    expect(email.html).not.toContain('<b>abcdefghij');
    expect(email.html).not.toContain('&lt;/b&gt;'); // coupé avant la fin
    expect(email.text).not.toContain(msg);
  });

  it('le logo est une image du site', () => {
    expect(renderAcknowledgment(base, options).html).toContain('src="https://yvaltt.com/email/logo-y.png"');
  });
});

describe('excerpt', () => {
  it('un message court reste entier', () => {
    expect(excerpt('  Court message. ')).toBe('Court message.');
  });

  it('un long message est coupé à la fin d’un mot, avec « … »', () => {
    const cut = excerpt('abcdefghij '.repeat(36).trim());
    expect(cut.length).toBeLessThanOrEqual(201);
    expect(cut).toMatch(/abcdefghij…$/);
  });
});

describe('sendContactEmails', () => {
  // Expéditeur tiré de la configuration (SMTP_FROM), jamais écrit en dur.
  const sender = { name: 'YVALTT', address: 'contact@example.com' };
  const smtp = { host: 'smtp.example.com', port: 465, secure: true, user: 'moi@example.com', pass: 'x', from: sender };
  const config = { smtp, to: 'yvan@example.com', ...options };

  function fakeTransport(failOn?: 'notification' | 'acknowledgment') {
    const sent: MailMessage[] = [];
    const transport = {
      sendMail: vi.fn(async (mail: MailMessage) => {
        const kind = sent.length === 0 ? 'notification' : 'acknowledgment';
        if (kind === failOn) throw new Error('535 détail SMTP qui ne doit jamais sortir');
        sent.push(mail);
        return {};
      }),
      close: vi.fn(),
    };
    return { sent, transport, createTransport: vi.fn(() => transport) };
  }

  it('envoie la notification, puis l’accusé de réception', async () => {
    const fake = fakeTransport();
    const result = await sendContactEmails(base, config, { createTransport: fake.createTransport, now: () => SENT_AT });
    expect(result).toEqual({ acknowledged: true });
    expect(fake.createTransport).toHaveBeenCalledWith(
      expect.objectContaining({ host: 'smtp.example.com', port: 465, secure: true, auth: { user: 'moi@example.com', pass: 'x' } }),
    );
    expect(fake.sent[0]).toMatchObject({
      from: sender,
      to: 'yvan@example.com',
      replyTo: { name: 'Ada Lovelace', address: 'ada@example.com' },
      subject: 'Nouveau message de Ada Lovelace · Une mission de développement logiciel',
    });
    expect(fake.sent[1]).toMatchObject({
      from: sender,
      to: { name: 'Ada Lovelace', address: 'ada@example.com' },
      subject: 'Votre message à Yvan Tchoutouo est bien arrivé',
    });
    expect(fake.transport.close).toHaveBeenCalled();
  });

  it('notification en échec : ContactSendError sans le détail SMTP, et pas d’accusé', async () => {
    const fake = fakeTransport('notification');
    const error = await sendContactEmails(base, config, { createTransport: fake.createTransport }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ContactSendError);
    expect(String((error as Error).message)).not.toContain('535');
    expect(fake.transport.sendMail).toHaveBeenCalledTimes(1);
    expect(fake.transport.close).toHaveBeenCalled();
  });

  it('acknowledge: false (plafond atteint) : seule la notification part', async () => {
    const fake = fakeTransport();
    const result = await sendContactEmails(base, { ...config, acknowledge: false }, { createTransport: fake.createTransport });
    expect(result).toEqual({ acknowledged: false });
    expect(fake.sent).toHaveLength(1);
    expect(fake.sent[0]).toMatchObject({ to: 'yvan@example.com' });
    expect(fake.transport.close).toHaveBeenCalled();
  });

  it('accusé en échec : la notification est partie, acknowledged vaut false', async () => {
    const fake = fakeTransport('acknowledgment');
    expect(await sendContactEmails(base, config, { createTransport: fake.createTransport })).toEqual({ acknowledged: false });
    expect(fake.sent).toHaveLength(1);
  });
});
