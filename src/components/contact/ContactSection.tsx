import Image from 'next/image';
import { getLocale, getTranslations } from 'next-intl/server';
import photo from '@/assets/yvan-photo.jpg';
import { Reveal } from '@/components/ui/Reveal';
import { SectionTitle } from '@/components/ui/SectionTitle';
import type { Locale } from '@/i18n/routing';
import { TURNSTILE_SITE_KEY } from '@/lib/contact/config';
import { known } from '@/lib/content/missing';
import { getProfile, type ProfileView } from '@/lib/content/resolve';
import { ContactChannels, type Channel, type ChannelValue } from './ContactChannels';
import { ContactForm } from './ContactForm';
import { HanoiClock } from './HanoiClock';

type ContactSectionProps = {
  /** travailler : bas de l'accueil (Home.dc.html) ; contact : page À propos (Contact.dc.html). */
  id: 'travailler' | 'contact';
};

function emailValues(profile: ProfileView): ChannelValue[] {
  const pro = known(profile.proEmail);
  // Adresse professionnelle : lien si elle est connue, emplacement en développement, rien en production.
  const first: ChannelValue[] = pro
    ? [{ text: pro, href: `mailto:${pro}`, copy: true }]
    : profile.proEmail
      ? [{ text: profile.proEmail, href: null, copy: false }]
      : [];
  return [...first, { text: profile.contactEmail, href: `mailto:${profile.contactEmail}`, copy: true }];
}

/**
 * Carte de coordonnées reliée à la photo, puis le formulaire (#message). Même contenu sur
 * l'accueil et sur À propos ; seul l'en-tête change.
 */
export async function ContactSection({ id }: ContactSectionProps) {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations('contact');
  const profile = getProfile(locale);
  const [first = '', second = '', ...rest] = profile.name.split(' ');

  const channels: Channel[] = [
    { label: 'LinkedIn', icon: 'in', values: [{ text: profile.linkedin.label, href: profile.linkedin.href, copy: false }] },
    { label: 'GitHub', icon: 'gh', values: [{ text: profile.github.label, href: profile.github.href, copy: false }] },
    { label: t('fMail'), icon: 'mail', values: emailValues(profile) },
    {
      label: t('phone'),
      icon: 'tel',
      values: profile.phones.map((phone) => ({ text: phone.display, href: phone.href, note: t(phone.country), copy: true })),
    },
  ];

  const body = (
    <>
      <Reveal className="yv-contact flex items-center justify-center">
        <div className="yv-ccard relative z-1 box-border flex min-w-0 flex-[0_1_604px] flex-col gap-4 rounded-[20px] border border-line bg-[image:var(--card)] px-6.5 py-6 shadow-[var(--lift)]">
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2.5">
            <h3 className="yv-cname m-0 font-display text-[28px] leading-[1.05] font-bold tracking-[-0.02em] text-accent">
              {first} {second} <br />
              {rest.join(' ')}
            </h3>
            <HanoiClock timeZone={profile.timeZone} city={t('cCity')} label={t('cClock')} />
          </div>
          <span className="font-display text-[17px] font-semibold">{t('cHow')}</span>
          <ContactChannels channels={channels} />
        </div>
        <div className="yv-link-h relative h-0.5 min-w-14 flex-[0_1_120px] bg-line" aria-hidden="true">
          <span className="absolute -top-1 left-[-5px] h-2.5 w-2.5 rounded-full bg-accent" />
          <span className="absolute right-[-5px] -top-1 h-2.5 w-2.5 rounded-full bg-accent" />
          <span className="yv-travel absolute top-[-3px] -ml-1 h-2 w-2 rounded-full bg-lime shadow-[0_0_0_4px_rgba(198,241,91,0.22)]" />
        </div>
        <div className="yv-link-v relative mx-auto my-0 hidden h-14 w-0.5 bg-line" aria-hidden="true">
          <span className="yv-travel-v absolute left-[-3px] -mt-1 h-2 w-2 rounded-full bg-lime" />
        </div>
        <div className="yv-photo relative h-80 w-80 flex-none">
          <svg className="yv-orbit absolute -inset-8.5 h-[calc(100%+68px)] w-[calc(100%+68px)] overflow-visible" aria-hidden="true" viewBox="0 0 388 388">
            <circle cx="194" cy="194" r="188" fill="none" stroke="#00C9D8" strokeWidth="1" strokeDasharray="3 7" opacity="0.6" />
            <circle cx="194" cy="6" r="7" fill="#C6F15B" />
            <circle cx="356" cy="288" r="6" fill="#F47721" />
            <circle cx="40" cy="300" r="5" fill="#835CFF" />
          </svg>
          <div className="absolute inset-0 overflow-hidden rounded-full border-2 border-accent bg-[#0C1519]">
            <Image
              src={photo}
              alt={t('photoAlt')}
              fill
              sizes="(max-width: 759px) 240px, 320px"
              placeholder="blur"
              className="object-cover"
              style={{ objectPosition: '50% 30%' }}
            />
          </div>
        </div>
      </Reveal>
      <div className="-mt-2 -mb-4 flex flex-col items-center" aria-hidden="true">
        <span className="h-7 w-0.5 bg-line" />
        <span className="inline-flex h-7.5 items-center rounded-full border border-line bg-bg px-3.5 text-[12px] font-semibold tracking-[0.08em] text-muted uppercase">
          {t('orMsg')}
        </span>
        <span className="h-7 w-0.5 bg-line" />
      </div>
      <Reveal
        id="message"
        className="yv-form mx-auto box-border w-full max-w-205 rounded-[20px] border border-hair bg-[image:var(--card)] p-8.5 shadow-[var(--lift)]"
      >
        <ContactForm
          email={profile.contactEmail}
          legalEmail={known(profile.proEmail) ?? profile.contactEmail}
          locale={locale}
          page={id === 'contact' ? 'about' : 'home'}
          turnstileSiteKey={TURNSTILE_SITE_KEY}
        />
      </Reveal>
    </>
  );

  if (id === 'contact') {
    const tc = await getTranslations('common');
    const ta = await getTranslations('about');
    return (
      <section id="contact" aria-labelledby="contact-titre" className="yv-sec mx-auto flex max-w-300 flex-col gap-12 px-6 pt-8 pb-28">
        <div className="flex flex-col items-center gap-4 text-center">
          <SectionTitle id="contact-titre" title={tc('nav.contact')} intro={ta('contactIntro')} />
        </div>
        {body}
      </section>
    );
  }

  const th = await getTranslations('home');
  return (
    <section id="travailler" aria-labelledby="travailler-titre" className="border-t border-hair">
      <div className="yv-sec mx-auto flex max-w-300 flex-col gap-12 px-6 pt-24 pb-28">
        <div className="flex flex-col items-center gap-4.5 text-center">
          <SectionTitle id="travailler-titre" title={th('workEyebrow')} />
          <p className="m-0 max-w-[30ch] font-display text-[clamp(21px,2vw,26px)] leading-[1.3] font-medium tracking-[-0.01em] text-balance text-fg">
            {th('workTitle')}
          </p>
          <p className="m-0 max-w-[40em] text-[17px] leading-[1.6] text-muted">{th('workIntro')}</p>
        </div>
        {body}
      </div>
    </section>
  );
}
