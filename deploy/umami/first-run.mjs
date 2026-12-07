// Premier lancement d'Umami, exécuté DANS le conteneur « umami » par first-run.sh (Node 22).
// Le mot de passe choisi arrive sur l'entrée standard ; il n'est jamais affiché.
//
// 1. Connexion au compte admin avec ce mot de passe ; sinon avec celui d'origine (« umami »),
//    aussitôt remplacé.
// 2. Le mot de passe d'origine doit être refusé.
// 3. Le site yvaltt.com est créé s'il manque. Son identifiant, une valeur publique, est écrit
//    sur la sortie standard, et rien d'autre.
//
// Les messages d'erreur ne citent que des codes HTTP.
import { readFileSync } from 'node:fs';

// UMAMI_API ne sert qu'à essayer le script contre un faux Umami, hors du conteneur.
const API = process.env.UMAMI_API ?? 'http://localhost:3000/api';
const DOMAIN = 'yvaltt.com';
const DEFAULT_PASSWORD = 'umami';

async function api(method, path, { body, token } = {}) {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, data: await response.json().catch(() => null) };
}

const login = (secret) => api('POST', '/auth/login', { body: { username: 'admin', password: secret } });

async function main() {
  const password = readFileSync(0, 'utf8').trim();
  if (password.length < 16) throw new Error("mot de passe absent ou trop court sur l'entrée standard");

  let session = await login(password);
  if (session.status !== 200) {
    const initial = await login(DEFAULT_PASSWORD);
    if (initial.status !== 200) {
      throw new Error(`connexion refusée avec le mot de passe enregistré (HTTP ${session.status}) et avec celui d'origine (HTTP ${initial.status})`);
    }
    const changed = await api('POST', '/me/password', {
      token: initial.data?.token,
      body: { currentPassword: DEFAULT_PASSWORD, newPassword: password },
    });
    if (changed.status !== 200) throw new Error(`changement du mot de passe refusé (HTTP ${changed.status})`);
    session = await login(password);
    if (session.status !== 200) throw new Error(`connexion refusée après le changement (HTTP ${session.status})`);
    console.error("first-run : mot de passe d'origine remplacé");
  }

  if ((await login(DEFAULT_PASSWORD)).status === 200) throw new Error("le mot de passe d'origine est encore accepté");

  const token = session.data?.token;
  const list = await api('GET', '/websites', { token });
  if (list.status !== 200) throw new Error(`liste des sites refusée (HTTP ${list.status})`);
  const sites = Array.isArray(list.data) ? list.data : (list.data?.data ?? []);
  let site = sites.find((website) => website.domain === DOMAIN);
  if (!site) {
    const created = await api('POST', '/websites', { token, body: { name: DOMAIN, domain: DOMAIN } });
    if (created.status !== 200 || !created.data?.id) throw new Error(`création du site refusée (HTTP ${created.status})`);
    site = created.data;
    console.error(`first-run : site ${DOMAIN} créé`);
  }
  console.log(site.id);
}

try {
  await main();
} catch (error) {
  // Le message seul, sans pile : rien d'autre que des codes HTTP ne sort.
  console.error(`first-run : ${error instanceof Error ? error.message : 'erreur inattendue'}`);
  process.exit(1);
}
