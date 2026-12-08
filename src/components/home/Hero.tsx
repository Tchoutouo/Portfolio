import { Fragment } from 'react';
import { getLocale, getTranslations } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import { eventAttributes } from '@/lib/analytics';
import { known } from '@/lib/content/missing';
import { getHome, getProfile } from '@/lib/content/resolve';
import { HeroParallax } from './HeroParallax';
import { Stats } from './Stats';

/**
 * Présentation de l'accueil (Home.dc.html, HERO) : disponibilité, phrase d'accroche animée mot
 * à mot, chiffres avec veilleuse, logo Y en 3D qui suit le pointeur. Le bouton CV n'apparaît
 * qu'une fois le fichier fourni (en développement : son emplacement).
 */
export async function Hero() {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations('home');
  const { stats } = getHome(locale);
  const { cv } = getProfile(locale);
  const words = t('heroWords').split(' ');

  return (
    <HeroParallax className="mx-auto flex max-w-300 flex-wrap items-center gap-x-12 gap-y-8 px-6 pt-12 pb-24">
      {/* Premier rendu retenu jusqu'aux boutons, donc après l'accroche (Chrome 124 et suivants ;
          React place ce lien dans <head>). Sans lui, un HTML lu en deux temps peut peindre la page
          sans l'accroche, le plus grand texte de l'écran : le LCP vient alors après le FCP, et
          Lighthouse le recalcule après le chargement des scripts. */}
      <link rel="expect" href="#hero-actions" blocking="render" />
      <div className="flex min-w-0 flex-[1_1_560px] flex-col gap-7">
        <span className="yv-up inline-flex h-7.5 items-center gap-2 self-start rounded-full border border-hair px-3 text-[13px] font-medium">
          <span className="h-2 w-2 rounded-full bg-lime shadow-[0_0_0_3px_rgba(198,241,91,0.2)]" aria-hidden="true" />
          {t('avail')}
        </span>
        <p className="yv-up m-0 text-[17px] text-muted [animation-delay:0ms]">
          <span className="font-semibold text-fg">{t('heroName')}</span>
          {t('heroRole')}
        </p>
        {/* Espaces réelles entre les mots : invisibles dans la grille flex, lues par les lecteurs d'écran. */}
        <h1 className="m-0 flex max-w-[15ch] flex-wrap gap-x-[0.26em] font-display text-[clamp(40px,5vw,66px)] leading-[1.04] font-semibold tracking-[-0.032em]">
          {words.map((word, i) => (
            <Fragment key={i}>
              {i > 0 ? ' ' : null}
              <span className="yv-w">
                <span style={{ animationDelay: `${80 + i * 60}ms` }}>{word}</span>
              </span>
            </Fragment>
          ))}
        </h1>
        <p className="yv-up m-0 max-w-[33em] text-[19px] leading-[1.6] text-muted [animation-delay:560ms]">{t('heroP')}</p>
        <div id="hero-actions" className="yv-up flex flex-wrap gap-3 [animation-delay:660ms]">
          <a
            href="#travaux"
            className="yv-btn yv-primary inline-flex h-13 items-center rounded-full bg-lime px-6.5 text-[16px] font-semibold text-ink no-underline"
          >
            {t('seeProjects')}
          </a>
          {cv !== null ? (
            <a
              href={known(cv) ?? '#'}
              {...eventAttributes('cv_download', { location: 'hero' })}
              className="yv-btn box-border inline-flex h-13 items-center rounded-full border border-fg px-6.5 text-[16px] font-medium text-fg no-underline"
            >
              {known(cv) ? t('cv') : cv}
            </a>
          ) : null}
        </div>
        <Stats stats={stats} />
      </div>
      <HeroArt />
    </HeroParallax>
  );
}

/** Logo Y en 3D : quatre couches décalées en profondeur, rubans et ellipse en fond. */
function HeroArt() {
  return (
    <div className="yv-art flex-[1_1_380px] min-w-0 h-125 relative flex items-center justify-center" data-art="" aria-hidden="true">
      <svg className="yv-par absolute inset-0 w-full h-full [transform:translate(calc(var(--tx,_0)_*_-16px),_calc(var(--ty,_0)_*_-10px))]" viewBox="0 0 460 500" preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id="hm-r1" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#C6F15B" />
            <stop offset="1" stopColor="#F47721" />
          </linearGradient>
          <linearGradient id="hm-r2" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#E85D24" />
            <stop offset="1" stopColor="#9A3A12" />
          </linearGradient>
        </defs>
        <polygon className="yv-grow [transform-origin:0%_100%] [animation-delay:450ms]" points="20,430 238,262 262,302 52,468" fill="url(#hm-r1)" />
        <polygon className="yv-grow [transform-origin:0%_100%] [animation-delay:800ms]" points="238,262 430,96 446,140 262,302" fill="url(#hm-r2)" />
        <ellipse className="yv-draw [animation-delay:900ms]" cx="230" cy="255" rx="205" ry="62" fill="none" stroke="#00C9D8" strokeWidth="1.2" opacity="0.6" transform="rotate(-14 230 255)" />
      </svg>
      <div className="relative w-52.5 h-64 [perspective:1200px]">
        <div className="yv-tilt absolute inset-0 [transform-style:preserve-3d] [transform:rotateY(calc(var(--tx,_0)_*_26deg))_rotateX(calc(var(--ty,_0)_*_-16deg))]">
          <div className="yv-sway absolute inset-0 [transform-style:preserve-3d]">
            <svg className="yv-depth absolute inset-0 [transform:translateZ(-27px)] [animation-delay:1050ms]" width="210" height="256" viewBox="0 0 160 195">
              <g fill="#2E4410">
                <polygon points="0,0 48,58 78,90 78,133 25,190 48,100" />
                <polygon points="0,0 75,0 48,58" />
              </g>
              <g fill="#5C2A0E">
                <polygon points="75,0 156,0 105,50 130,80 78,90 48,58" />
                <polygon points="78,90 130,80 130,125 78,160" />
              </g>
            </svg>
            <svg className="yv-depth absolute inset-0 [transform:translateZ(-18px)] [animation-delay:1000ms]" width="210" height="256" viewBox="0 0 160 195">
              <g fill="#4F7410">
                <polygon points="0,0 48,58 78,90 78,133 25,190 48,100" />
                <polygon points="0,0 75,0 48,58" />
              </g>
              <g fill="#8A3C12">
                <polygon points="75,0 156,0 105,50 130,80 78,90 48,58" />
                <polygon points="78,90 130,80 130,125 78,160" />
              </g>
            </svg>
            <svg className="yv-depth absolute inset-0 [transform:translateZ(-9px)] [animation-delay:950ms]" width="210" height="256" viewBox="0 0 160 195">
              <g fill="#7AAA0C">
                <polygon points="0,0 48,58 78,90 78,133 25,190 48,100" />
                <polygon points="0,0 75,0 48,58" />
              </g>
              <g fill="#C2561A">
                <polygon points="75,0 156,0 105,50 130,80 78,90 48,58" />
                <polygon points="78,90 130,80 130,125 78,160" />
              </g>
            </svg>
            <svg className="absolute inset-0 overflow-visible" width="210" height="256" viewBox="0 0 160 195">
              <polygon className="yv-facet [--fx:-60px] [--fy:40px] [--fr:-25deg] [animation-delay:250ms]" points="0,0 48,58 78,90 78,133 25,190 48,100" fill="#A3D900" />
              <polygon className="yv-facet [--fx:-50px] [--fy:-50px] [--fr:30deg] [animation-delay:350ms]" points="0,0 75,0 48,58" fill="#C6F15B" />
              <polygon className="yv-facet [--fx:60px] [--fy:-40px] [--fr:20deg] [animation-delay:450ms]" points="75,0 156,0 105,50 130,80 78,90 48,58" fill="#F47721" />
              <polygon className="yv-facet [--fx:50px] [--fy:50px] [--fr:-30deg] [animation-delay:550ms]" points="78,90 130,80 130,125 78,160" fill="#E85D24" />
              <polygon className="yv-facet [--fx:30px] [--fy:-60px] [--fr:90deg] [animation-delay:700ms]" points="110,50 117,43 125,51 118,60" fill="#C6F15B" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
