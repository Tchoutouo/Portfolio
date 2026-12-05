import { Inter, JetBrains_Mono, Space_Grotesk } from 'next/font/google';

const display = Space_Grotesk({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-space-grotesk',
  display: 'swap',
});

const sans = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-inter',
  display: 'swap',
});

// Police du bloc de code des articles : non préchargée ailleurs.
const mono = JetBrains_Mono({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-jetbrains-mono',
  display: 'swap',
  preload: false,
});

/** Variables CSS des trois polices du site, à poser sur <html>. */
export const fontVariables = `${display.variable} ${sans.variable} ${mono.variable}`;
