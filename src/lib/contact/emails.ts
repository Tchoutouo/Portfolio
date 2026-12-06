// Gabarits des deux e-mails du formulaire (Emails.dc.html) :
//  - la notification à Yvan, toujours en français ;
//  - l'accusé de réception au visiteur, dans la langue de la page (textes dans messages/*.json).
// HTML en tableaux avec styles en ligne, la seule mise en page que lisent tous les clients de
// messagerie, plus une version texte. Tout ce que saisit le visiteur est échappé dans le HTML.
import { createTranslator } from 'next-intl';
import { profile } from '@content/profile';
import { routing, type Locale } from '@/i18n/routing';
import { SITE_URL } from '@/lib/site';
import en from '../../../messages/en.json';
import fr from '../../../messages/fr.json';
import type { ContactData } from './validate';

const MESSAGES = { fr, en } as const;

export type Email = { subject: string; html: string; text: string };

/** Couleurs du thème clair des maquettes. */
const C = {
  page: '#E9EEE7',
  card: '#FFFFFF',
  border: '#D3DBD2',
  ink: '#101B20',
  inkFg: '#F5F7F2',
  muted: '#53616A',
  lime: '#C6F15B',
  link: '#3F5A00',
  quote: '#F5F7F2',
  accent: '#F47721',
} as const;
const SANS = 'Inter, Arial, sans-serif';
const DISPLAY = "'Space Grotesk', Arial, sans-serif";

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Texte saisi sur plusieurs lignes : échappé, retours à la ligne en <br>. */
const multiline = (value: string) => escapeHtml(value).replace(/\r\n|\r|\n/g, '<br>');
/** Un nom tient sur une ligne (objet, en-têtes, bouton). */
const singleLine = (value: string) => value.replace(/\s+/g, ' ').trim();
const firstName = (name: string) => singleLine(name).split(' ')[0] ?? '';

/** Début du message : au plus `max` caractères, coupé à la fin d'un mot, suivi de « … ». */
export function excerpt(text: string, max = 200): string {
  const chars = Array.from(text.trim());
  if (chars.length <= max) return chars.join('');
  const cut = chars.slice(0, max).join('');
  const lastSpace = cut.search(/\s\S*$/);
  return `${(lastSpace > max / 2 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

/**
 * Contenu d'une balise de `t.markup` : typé `string`, mais next-intl passe en réalité un
 * tableau de morceaux de texte.
 */
const chunkText = (chunks: unknown) => (Array.isArray(chunks) ? chunks.join('') : String(chunks));

/** Lien mailto sûr : la partie locale et le domaine sont encodés séparément. */
function mailto(address: string): string {
  const at = address.lastIndexOf('@');
  return `mailto:${encodeURIComponent(address.slice(0, at))}@${encodeURIComponent(address.slice(at + 1))}`;
}

const subjectLabel = (locale: Locale, subj: ContactData['subj']) =>
  subj ? MESSAGES[locale].contact.subjects[subj] : MESSAGES[locale].contact.noSubj;

function layout(lang: Locale, title: string, body: string, siteUrl: string): string {
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background:${C.page};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.page};">
<tr><td align="center" style="padding:28px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background:${C.card};border:1px solid ${C.border};border-radius:12px;border-collapse:separate;font-family:${SANS};color:${C.ink};">
<tr><td style="background:${C.ink};padding:18px 24px;border-radius:11px 11px 0 0;">
<img src="${escapeHtml(siteUrl)}/email/logo-y.png" width="26" height="32" alt="" style="display:inline-block;vertical-align:middle;border:0;">
<span style="display:inline-block;vertical-align:middle;margin-left:10px;font-family:${DISPLAY};font-weight:700;font-size:18px;color:${C.inkFg};">YVALTT</span>
</td></tr>
<tr><td style="padding:26px 24px;font-size:15px;line-height:1.6;">
${body}
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>
`;
}

const heading = (text: string) =>
  `<p style="margin:0 0 14px;font-family:${DISPLAY};font-weight:600;font-size:22px;line-height:1.3;">${text}</p>`;
const paragraph = (html: string, style = '') => `<p style="margin:0 0 14px;${style}">${html}</p>`;
const footer = (text: string, size: string) =>
  `<p style="margin:0;font-size:${size};line-height:1.6;color:${C.muted};border-top:1px solid ${C.page};padding-top:12px;">${text}</p>`;

/** Date d'envoi à l'heure de Hanoï : « 5 décembre 2026 à 23:02 (UTC+7) ». */
function sentAtLabel(date: Date): string {
  const label = new Intl.DateTimeFormat('fr-FR', { timeZone: profile.timeZone, dateStyle: 'long', timeStyle: 'short' }).format(date);
  return `${label} (UTC+7)`;
}

/** Notification à Yvan (en français), avec Reply-To = le visiteur (posé par l'envoi). */
export function renderNotification(data: ContactData, sentAt: Date): Email {
  const name = singleLine(data.name);
  const topic = data.subj ? MESSAGES.fr.contact.subjects[data.subj] : '';
  const subject = topic ? `Nouveau message de ${name} · ${topic}` : `Nouveau message de ${name}`;
  const lang = data.locale.toUpperCase();
  const when = sentAtLabel(sentAt);
  const footnote = `Envoyé par le formulaire de yvaltt.com le ${when} · Consentement au traitement des données : oui`;
  const rows: [string, string][] = [
    ['Nom', escapeHtml(name)],
    ['E-mail', escapeHtml(data.mail)],
    ['Sujet', escapeHtml(subjectLabel('fr', data.subj))],
    ['Langue', lang],
    ['Message', multiline(data.msg)],
  ];
  const table = rows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:8px 0;color:${C.muted};width:110px;vertical-align:top;font-size:14px;">${label}</td><td style="padding:8px 0;font-size:15px;">${value}</td></tr>`,
    )
    .join('\n');
  const body = [
    heading('Nouveau message depuis yvaltt.com'),
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:0 0 14px;">\n${table}\n</table>`,
    paragraph(
      `<a href="${escapeHtml(mailto(data.mail))}" style="display:inline-block;padding:12px 20px;border-radius:999px;background:${C.lime};color:${C.ink};font-weight:600;text-decoration:none;">Répondre à ${escapeHtml(name)}</a>`,
      'margin-top:6px;',
    ),
    footer(escapeHtml(footnote), '12.5px'),
  ].join('\n');
  const text = [
    'Nouveau message depuis yvaltt.com',
    '',
    `Nom : ${name}`,
    `E-mail : ${data.mail}`,
    `Sujet : ${subjectLabel('fr', data.subj)}`,
    `Langue : ${lang}`,
    '',
    'Message :',
    data.msg,
    '',
    `Répondre à ${name} : ${data.mail}`,
    '',
    footnote,
    '',
  ].join('\n');
  return { subject, html: layout('fr', subject, body, SITE_URL), text };
}

/** Accusé de réception au visiteur, dans la langue de la page. */
export function renderAcknowledgment(data: ContactData, { legalEmail, siteUrl }: { legalEmail: string; siteUrl: string }): Email {
  const { locale } = data;
  const t = createTranslator({ locale, messages: MESSAGES[locale], namespace: 'emails' });
  const subject = t('ackSubject');
  const title = t('ackTitle', { firstName: firstName(data.name) });
  const topicLine = t('ackSubjectLine', { subject: subjectLabel(locale, data.subj) });
  const quote = excerpt(data.msg);
  const projects = `${siteUrl}/${locale}${routing.pathnames['/projets'][locale]}`;
  const research = `${siteUrl}/${locale}${routing.pathnames['/recherche'][locale]}`;
  const link = (href: string) => (chunks: unknown) =>
    `<a href="${escapeHtml(href)}" style="color:${C.link};font-weight:600;">${escapeHtml(chunkText(chunks))}</a>`;
  const browseHtml = t.markup('ackBrowse', { projects: link(projects), research: link(research) });
  const browseText = t.markup('ackBrowse', {
    projects: (chunks: unknown) => `${chunkText(chunks)} (${projects})`,
    research: (chunks: unknown) => `${chunkText(chunks)} (${research})`,
  });
  const footnote = t('ackFooter', { email: legalEmail });
  const body = [
    heading(escapeHtml(title)),
    paragraph(escapeHtml(t('ackIntro'))),
    `<div style="margin:0 0 14px;padding:14px 16px;border-radius:10px;background:${C.quote};border-left:4px solid ${C.accent};font-size:14px;line-height:1.55;"><b>${escapeHtml(t('ackYourMessage'))}</b><br>${escapeHtml(topicLine)}<br>${multiline(quote)}</div>`,
    paragraph(browseHtml),
    paragraph(
      `${escapeHtml(profile.shortName)}<br><span style="color:${C.muted};font-size:14px;">${escapeHtml(t('ackRole'))}</span>`,
      'margin-top:4px;',
    ),
    footer(escapeHtml(footnote), '12px'),
  ].join('\n');
  const text = [
    title,
    '',
    t('ackIntro'),
    '',
    t('ackYourMessage'),
    topicLine,
    quote,
    '',
    browseText,
    '',
    profile.shortName,
    t('ackRole'),
    '',
    footnote,
    '',
  ].join('\n');
  return { subject, html: layout(locale, subject, body, siteUrl), text };
}
