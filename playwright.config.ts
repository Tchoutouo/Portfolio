import { defineConfig, devices } from '@playwright/test';

const PORT = 3100;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'mobile',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
    // Les deux autres moteurs des visiteurs : Firefox sur grand écran, Safari (WebKit) sur
    // téléphone (iPhone 13 : écran de 390 × 844, fenêtre de 390 × 664 sous les barres, tactile).
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'webkit',
      use: { ...devices['iPhone 13'] },
    },
  ],
  webServer: {
    // Les tests tournent sur le build de production, où les emplacements sont masqués.
    command: `npm run build && npm run start -- ${PORT}`,
    // Tests hermétiques : ni widget Turnstile (clé publique de .env.production) ni e-mail réel
    // (.env.local). Une variable définie, même vide, n'est pas remplacée par les fichiers .env.
    env: {
      NEXT_PUBLIC_TURNSTILE_SITE_KEY: '',
      TURNSTILE_SECRET_KEY: '',
      SMTP_HOST: '',
      SMTP_USER: '',
      SMTP_PASS: '',
      // Assistant en mode démonstration, sans limite gênante pour la suite.
      OPENAI_API_KEY: '',
      OPENAI_MODEL: '',
      OPENAI_EMBEDDING_MODEL: '',
      ASSISTANT_DAILY_LIMIT: '1000',
      // Pas de script de mesure d'audience (identifiant de .env.production) : rien ne part vers Umami.
      NEXT_PUBLIC_UMAMI_WEBSITE_ID: '',
      NEXT_PUBLIC_UMAMI_SRC: '',
    },
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
  },
});
