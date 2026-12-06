import { useId } from 'react';

/** États de l'assistant (Assistant.dc.html) : repos, écoute, réflexion, parole. */
export type AvatarState = 'idle' | 'listening' | 'thinking' | 'speaking';

type AvatarArtProps = {
  size: number;
  /** Identifiant du masque circulaire, unique dans la page. */
  clipId: string;
  state?: AvatarState;
};

/**
 * Le dessin du portrait, sans hook : les images de partage (next/og) le rendent aussi, sans CSS.
 * D'où la couleur de l'anneau et les points masqués en attributs ; avatar.css garde la main sur
 * le site, une règle CSS l'emportant sur un attribut de présentation.
 */
export function AvatarArt({ size, clipId: clip, state = 'idle' }: AvatarArtProps) {
  return (
    <svg className="yv-av" data-state={state} width={size} height={size} viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <clipPath id={clip}>
          <circle cx="100" cy="100" r="92" />
        </clipPath>
      </defs>
      <circle cx="100" cy="100" r="96" fill="#13232A" />
      <g clipPath={`url(#${clip})`}>
        <g className="yv-av-body">
          <path d="M10 204 C14 170 38 156 70 150 L100 176 L130 150 C162 156 186 170 190 204 Z" fill="#0A1013" />
          <path d="M70 150 L100 176 L88 204 L60 204 L56 168 Z" fill="#141D21" />
          <path d="M130 150 L100 176 L112 204 L140 204 L144 168 Z" fill="#141D21" />
          <path d="M146 182 L160 178 L157 186 Z" fill="#F5F7F2" />
          <path d="M80 128 L120 128 L126 154 L100 176 L74 154 Z" fill="#161C1F" />
          <path d="M82 138 L118 138 M80 146 L120 146" stroke="#232B2F" strokeWidth="2" fill="none" />
          <path d="M86 116 L114 116 L117 132 L83 132 Z" fill="#4F2F22" />
        </g>
        <g className="yv-av-head">
          <ellipse cx="57" cy="94" rx="7" ry="11" fill="#5E3828" />
          <ellipse cx="143" cy="94" rx="7" ry="11" fill="#5E3828" />
          <path d="M58 86 C58 50 76 32 100 32 C124 32 142 50 142 86 C142 114 128 136 100 140 C72 136 58 114 58 86 Z" fill="#6B4130" />
          <ellipse cx="100" cy="60" rx="26" ry="12" fill="#77493A" opacity="0.7" />
          <path d="M58 82 C56 48 74 28 100 28 C126 28 144 48 142 82 C140 68 136 58 128 53 C120 47 110 46 100 46 C90 46 80 47 72 53 C64 58 60 68 58 82 Z" fill="#140F0D" />
          <path d="M60 92 C60 118 74 146 100 150 C126 146 140 118 140 92 C137 108 130 118 121 123 C114 127 108 129 100 129 C92 129 86 127 79 123 C70 118 63 108 60 92 Z" fill="#17100D" />
          <path d="M97 82 C96 92 93 99 91 102 C95 106 105 106 109 102 C107 99 104 92 103 82 Z" fill="#5A3526" />
          <path d="M93 103 C96 101 98 102 100 103 C102 102 104 101 107 103" stroke="#3E2219" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <g className="yv-av-brows">
            <path d="M72 76 Q83 70 93 75" stroke="#140F0D" strokeWidth="4" fill="none" strokeLinecap="round" />
            <path d="M107 75 Q117 70 128 76" stroke="#140F0D" strokeWidth="4" fill="none" strokeLinecap="round" />
          </g>
          <g className="yv-av-eye">
            <ellipse cx="83" cy="86" rx="6.5" ry="3.8" fill="#EDE5DE" />
            <circle className="yv-av-pupil" cx="83.5" cy="86" r="2.9" fill="#1A110D" />
          </g>
          <g className="yv-av-eye">
            <ellipse cx="117" cy="86" rx="6.5" ry="3.8" fill="#EDE5DE" />
            <circle className="yv-av-pupil" cx="116.5" cy="86" r="2.9" fill="#1A110D" />
          </g>
          <path d="M82 112 C88 106 95 107 100 109 C105 107 112 106 118 112 C111 114 105 113 100 112.5 C95 113 89 114 82 112 Z" fill="#17100D" />
          <ellipse className="yv-av-mouth" cx="100" cy="119" rx="9" ry="2.6" fill="#5B3226" />
          <path className="yv-av-lip" d="M91 118.5 Q100 121.5 109 118.5" stroke="#2E1812" strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>
      </g>
      <circle className="yv-av-ring" cx="100" cy="100" r="96" fill="none" stroke="#2A3A40" strokeWidth="6" />
      <g className="yv-av-dots" opacity="0">
        <circle cx="152" cy="36" r="7" fill="#F47721" />
        <circle cx="170" cy="22" r="5" fill="#F47721" />
        <circle cx="183" cy="11" r="3.5" fill="#F47721" />
      </g>
    </svg>
  );
}

/**
 * Portrait illustré d'Yvan (Article.dc.html, Assistant.dc.html), décoratif. Au repos, les yeux
 * clignent ; l'assistant l'anime selon son état (avatar.css).
 */
export function Avatar({ size = 48, state = 'idle' }: { size?: number; state?: AvatarState }) {
  return <AvatarArt size={size} clipId={useId()} state={state} />;
}
