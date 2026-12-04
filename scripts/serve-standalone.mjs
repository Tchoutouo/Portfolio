// Lance le serveur Next autonome, comme dans l'image Docker, après avoir copié les fichiers
// statiques à côté de lui (`next start` ne prend pas en charge `output: 'standalone'`).
// Usage : node scripts/serve-standalone.mjs [port]
import { spawn } from 'node:child_process';
import { cpSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const standalone = `${root}.next/standalone`;

if (!existsSync(`${standalone}/server.js`)) {
  console.error('Aucun build autonome : lancez d’abord « npm run build ».');
  process.exit(1);
}
cpSync(`${root}.next/static`, `${standalone}/.next/static`, { recursive: true });
if (existsSync(`${root}public`)) cpSync(`${root}public`, `${standalone}/public`, { recursive: true });

const port = process.argv[2] ?? process.env.PORT ?? '3000';
// « localhost », pas 127.0.0.1 : Next ramène 127.0.0.1 à « localhost » dans l'URL que voit le
// proxy, mais pas dans l'origine du serveur. Une réécriture de next-intl (/en/projects/… vers
// /en/projets/…) passerait pour externe et repasserait par le proxy, qui redirige en boucle.
// Le HOSTNAME hérité (nom de la machine, que certains shells exportent) est ignoré pour la même
// raison. Dans l'image Docker, qui lance server.js sans ce script : HOSTNAME=0.0.0.0.
const hostname = 'localhost';
const server = spawn(process.execPath, ['server.js'], {
  cwd: standalone,
  stdio: 'inherit',
  env: { ...process.env, PORT: port, HOSTNAME: hostname },
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.kill(signal));
server.on('exit', (code) => process.exit(code ?? 0));
