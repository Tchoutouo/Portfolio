// Gabarits des images de partage, d'après ShareImages.dc.html, pour ImageResponse (next/og).
// Le moteur de rendu ne lit que les styles en ligne : couleurs et tailles sont celles de la
// maquette. Les colonnes de texte ont une largeur fixe : sans elle, une ligne renvoyée à la
// suivante n'agrandit pas son bloc et chevauche le texte du dessous. Le coin arrondi et la
// bordure de la maquette appartiennent au cadre du canevas : l'image est un rectangle plein.
import type { ReactNode } from 'react';
import { AvatarArt } from '@/components/ui/Avatar';
import type { ArticleCardData, HomeCardData, ProjectCardData } from '@/lib/seo/og';

const INK = '#101B20';
const FG = '#F5F7F2';
const MUTED = '#B5C2C4';
const ORANGE = '#F47721';
const LIME = '#C6F15B';
const BORDER = '#2A3A40';
const DISPLAY = 'Space Grotesk';

/** Les facettes du Y ; la dernière, le petit losange, n'apparaît que dans le logo. */
const FACETS = [
  { points: '0,0 48,58 78,90 78,133 25,190 48,100', fill: '#A3D900' },
  { points: '0,0 75,0 48,58', fill: '#C6F15B' },
  { points: '75,0 156,0 105,50 130,80 78,90 48,58', fill: '#F47721' },
  { points: '78,90 130,80 130,125 78,160', fill: '#E85D24' },
  { points: '110,50 117,43 125,51 118,60', fill: '#C6F15B' },
];

function Frame({ url, children }: { url: string; children: ReactNode }) {
  return (
    <div style={{ width: 1200, height: 630, position: 'relative', display: 'flex', background: INK, color: FG, fontFamily: 'Inter' }}>
      <svg viewBox="0 0 160 195" width={520} height={634} style={{ position: 'absolute', right: -60, bottom: -90, opacity: 0.12 }}>
        {FACETS.slice(0, 4).map((facet) => (
          <polygon key={facet.points} points={facet.points} fill={facet.fill} />
        ))}
      </svg>
      <div style={{ position: 'absolute', left: 72, top: 64, display: 'flex', alignItems: 'center', gap: 12 }}>
        <svg viewBox="0 0 160 195" width={26} height={32}>
          {FACETS.map((facet) => (
            <polygon key={facet.points} points={facet.points} fill={facet.fill} />
          ))}
        </svg>
        <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 26 }}>YVALTT</span>
      </div>
      {children}
      <span style={{ position: 'absolute', left: 72, bottom: 60, fontSize: 22, color: MUTED }}>{url}</span>
    </div>
  );
}

export function HomeCard({ name, role, tagline, stats, site }: HomeCardData) {
  return (
    <Frame url={site}>
      <div style={{ position: 'absolute', left: 72, top: 168, display: 'flex', flexDirection: 'column', gap: 18, width: 640 }}>
        <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 76, lineHeight: 1, letterSpacing: -2.28 }}>{name}</span>
        <span style={{ fontSize: 30, fontWeight: 600, color: ORANGE }}>{role}</span>
        <span style={{ fontSize: 26, lineHeight: 1.4, color: MUTED }}>{tagline}</span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 10 }}>
          {stats.map((stat) => (
            <div
              key={stat.label}
              style={{ height: 44, padding: '0 18px', borderRadius: 999, border: '1px solid rgba(244,119,33,0.5)', display: 'flex', alignItems: 'center', fontSize: 20 }}
            >
              <span style={{ color: ORANGE, fontWeight: 600, marginRight: 6 }}>{stat.value}</span>
              <span>{stat.label}</span>
            </div>
          ))}
        </div>
      </div>
      <div style={{ position: 'absolute', right: 90, top: 135, display: 'flex' }}>
        <AvatarArt size={360} clipId="og-avatar" />
      </div>
    </Frame>
  );
}

export function ProjectCard({ kicker, title, subtitle, tags, metric, url }: ProjectCardData) {
  // Un titre long passe à 72 px pour tenir sur une ligne (« Onboarding Kagoo »).
  const titleSize = title.length > 14 ? 72 : 92;
  return (
    <Frame url={url}>
      <div style={{ position: 'absolute', left: 72, top: 170, display: 'flex', flexDirection: 'column', gap: 18, width: metric ? 600 : 760 }}>
        <span style={{ fontSize: 22, fontWeight: 600, color: LIME, letterSpacing: 1.76, textTransform: 'uppercase' }}>{kicker}</span>
        <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: titleSize, lineHeight: 1, letterSpacing: -titleSize * 0.03 }}>{title}</span>
        {subtitle ? <span style={{ fontSize: 28, lineHeight: 1.4, color: MUTED }}>{subtitle}</span> : null}
        {tags.length > 0 ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 8 }}>
            {tags.map((tag) => (
              <div key={tag} style={{ height: 42, padding: '0 16px', borderRadius: 999, border: `1px solid ${BORDER}`, display: 'flex', alignItems: 'center', fontSize: 19 }}>
                {tag}
              </div>
            ))}
          </div>
        ) : null}
      </div>
      {metric ? (
        <div style={{ position: 'absolute', right: 80, top: 190, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', width: 400 }}>
          <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: metric.value.length <= 3 ? 150 : 120, lineHeight: 1, color: ORANGE }}>{metric.value}</span>
          {metric.label ? <span style={{ marginTop: 8, fontSize: 24, color: MUTED, textAlign: 'right' }}>{metric.label}</span> : null}
        </div>
      ) : null}
    </Frame>
  );
}

export function ArticleCard({ theme, title, byline, url }: ArticleCardData) {
  // Trois lignes au plus : au-delà, le titre passe en plus petit, puis il est coupé.
  const titleSize = title.length > 60 ? 56 : 70;
  return (
    <Frame url={url}>
      <div style={{ position: 'absolute', left: 72, top: 170, display: 'flex', flexDirection: 'column', gap: 22, width: 900 }}>
        <div style={{ alignSelf: 'flex-start', height: 40, padding: '0 16px', borderRadius: 999, background: ORANGE, color: INK, display: 'flex', alignItems: 'center', fontSize: 19, fontWeight: 600 }}>
          {theme}
        </div>
        <span
          style={{
            fontFamily: DISPLAY,
            fontWeight: 700,
            fontSize: titleSize,
            lineHeight: 1.05,
            letterSpacing: -titleSize * 0.03,
            display: 'block',
            lineClamp: 3,
          }}
        >
          {title}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <AvatarArt size={64} clipId="og-avatar" />
          <span style={{ fontSize: 24, color: MUTED }}>{byline}</span>
        </div>
      </div>
    </Frame>
  );
}
