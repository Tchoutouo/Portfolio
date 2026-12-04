import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Icon } from '@/components/ui/Icon';
import { iconColorCss } from '@/components/ui/IconColors';
import { LogoY } from '@/components/ui/LogoY';
import { SectionTitle } from '@/components/ui/SectionTitle';

describe('Icon', () => {
  it('pointe vers le symbole du sprite et reste décoratif', () => {
    const html = renderToStaticMarkup(createElement(Icon, { name: 'python', size: 15, fill: '#3776AB' }));
    expect(html).toContain('<use href="/icons.svg#yv-i-python"></use>');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('width="15"');
    expect(html).toContain('fill="#3776AB"');
  });
});

describe('LogoY', () => {
  it('garde les proportions du Y de l’en-tête (26 × 32)', () => {
    const html = renderToStaticMarkup(createElement(LogoY, { size: 32 }));
    expect(html).toContain('width="26"');
    expect(html).toContain('height="32"');
    expect(html).toContain('viewBox="0 0 160 195"');
    expect(html.match(/<polygon/g)).toHaveLength(5);
  });
});

describe('SectionTitle', () => {
  it('encadre le titre de deux lignes décoratives et ajoute l’introduction', () => {
    const html = renderToStaticMarkup(
      createElement(SectionTitle, { id: 'travaux-titre', title: 'Projets phares', intro: 'Une sélection.' }),
    );
    expect(html).toMatch(/<div class="yv-ht">.*<h2 id="travaux-titre"[^>]*>Projets phares<\/h2>.*<\/div><p[^>]*>Une sélection.<\/p>/);
    expect(html.match(/class="yv-hl[^"]*" aria-hidden="true"/g)).toHaveLength(2);
  });

  it('sert aussi de titre de page (h1), sans introduction', () => {
    const html = renderToStaticMarkup(createElement(SectionTitle, { as: 'h1', title: 'Projets' }));
    expect(html).toContain('<h1');
    expect(html).not.toContain('<p');
  });
});

describe('iconColorCss', () => {
  it('déclare une variable par icône, valeur sombre par défaut et claire sous data-theme="light"', () => {
    const css = iconColorCss({ python: { dark: '#FFD43B', light: '#3776AB' }, react: { dark: '#61DAFB', light: '#087EA4' } });
    expect(css).toBe(":root{--ic-python:#FFD43B;--ic-react:#61DAFB}[data-theme='light']{--ic-python:#3776AB;--ic-react:#087EA4}");
  });
});

