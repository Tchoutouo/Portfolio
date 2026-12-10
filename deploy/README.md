# Déploiement du portfolio

Design : `docs/superpowers/specs/2026-12-04-portfolio-yvaltt-design.md`, § 5.11. La méthode est
celle de dlmm-agent, avec un seul environnement : la production, sur https://yvaltt.com.

## Branches

| Branche | Effet d'un push | Adresse |
|---|---|---|
| `dev` (et toute autre) | tests et Lighthouse CI uniquement | — |
| `main` | tests et Lighthouse CI → déploiement en **production** | https://yvaltt.com |

```bash
# travail local
git checkout dev && … && git push                         # tests et Lighthouse CI seulement
# mise en production
git checkout main && git merge --ff-only dev && git push   # → yvaltt.com
```

Si les tests ou Lighthouse CI (seuils dans `lighthouserc.cjs`) échouent, rien n'est déployé. Le VPS considère la nouvelle version en bonne santé
quand deux conditions sont réunies :
- son conteneur est `healthy`, c'est-à-dire que `GET /api/health` répond ;
- `/fr` et `/en/projects` répondent 200, cette dernière adresse passant par la réécriture
  anglaise.

Sinon, il revient tout seul à la version précédente, et le job GitHub échoue. Un conteneur
`unhealthy`, une page en erreur ou une redirection font échouer la mise en ligne tout de suite.

Le déploiement tourne détaché de la connexion SSH : si le job GitHub est coupé, il va quand même
au bout sur le VPS. Son journal complet est dans `/opt/portfolio/logs/`, conservé 30 jours.

## Opérations courantes

- **Redéployer sans commit** : GitHub → Actions → « CI / Déploiement » → *Run workflow* sur
  `main`. Le même contenu ne déclenche aucune reconstruction.
- **Revenir à une version précise** (depuis ton PC, avec ta clé SSH habituelle) :
  ```bash
  ssh root@77.216.174.139 '/opt/portfolio/bin/deploy.sh <sha complet d'"'"'un commit de main>'
  ```
  Les versions en cours sont dans `/opt/portfolio/prod/current` et `previous`.
- **Changer la configuration** (secrets du formulaire, de l'assistant…) : à la main sur le VPS,
  dans `/opt/portfolio/prod/web.env` (root, droits 600), puis redéployer. Le pipeline ne touche
  jamais ce fichier.
- **Mettre à jour le script de déploiement** : il n'est pas mis à jour automatiquement, car c'est
  la frontière de sécurité de la clé GitHub. Après modification de `deploy/vps/` (`-p` conserve
  le droit d'exécution de `deploy.sh`) :
  ```bash
  scp -p deploy/vps/lib.sh deploy/vps/deploy.sh root@77.216.174.139:/opt/portfolio/bin/
  ```
- **Voir le dernier déploiement** :
  ```bash
  ssh root@77.216.174.139 'ls -t /opt/portfolio/logs/ | head -1 | xargs -I{} cat /opt/portfolio/logs/{}'
  ```
- **Tests des scripts** (sans Docker ni réseau, lancés aussi par la CI) :
  `bash deploy/vps/tests/test_lib.sh`, `test_deploy.sh` (refus) et `test_deploy_flow.sh`
  (bout en bout : retour arrière, nettoyage, verrou, coupure de connexion…).

## Activer le formulaire

Sans SMTP, le formulaire répond « indisponible » et propose d'écrire directement à l'adresse du
profil. Pour qu'il envoie les messages :

1. **Mot de passe d'application Gmail**, sur le compte qui envoie : activer la validation en deux
   étapes, puis Compte Google → Sécurité → Mots de passe des applications. Garder les
   16 caractères, sans espaces. Jamais le mot de passe du compte.
2. **Secrets, sur le VPS** : ajouter ces lignes à `/opt/portfolio/prod/web.env` (root, droits 600),
   avec un éditeur, jamais par une commande qui afficherait les valeurs :
   ```
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=465
   SMTP_USER=<adresse Gmail qui envoie>
   SMTP_PASS=<mot de passe d'application>
   # Facultatifs :
   # SMTP_FROM="<nom> <<adresse>>" (ou une adresse seule, ou un nom seul ; par défaut :
   #   « Yvan Tchoutouo » et SMTP_USER). Une autre adresse que SMTP_USER doit être un alias
   #   vérifié dans Gmail (Envoyer des e-mails en tant que), sinon Gmail met SMTP_USER.
   # CONTACT_TO=<destinataire des messages ; par défaut, l'adresse de contact du profil>
   ```
3. **Redéployer** le commit en ligne : même image, mais le conteneur est recréé avec la nouvelle
   configuration.
   ```bash
   ssh root@77.216.174.139 '/opt/portfolio/bin/deploy.sh <sha complet du commit en ligne>'
   ```
4. **Vérifier** : envoyer un message depuis https://yvaltt.com/fr#message. La notification arrive
   au destinataire, l'accusé de réception à l'adresse saisie. Le journal ne garde qu'une ligne
   `contact: <événement>` par envoi, sans donnée du visiteur :
   ```bash
   ssh root@77.216.174.139 'docker logs --since 1h portfolio-web 2>&1 | grep "contact:"'
   ```
   `contact: smtp_error EAUTH` : identifiants refusés (mot de passe d'application ?) ;
   `contact: sent_without_ack` : la notification est partie, pas l'accusé de réception.

**Limites, toujours actives** : 5 envois par heure et par IP, et 50 accusés de réception par jour
au total. Au-delà de ce plafond, la notification part seule (`contact: sent_ack_limited`). L'accusé
part vers l'adresse saisie et reprend un extrait du message : activer Turnstile en même temps que
le SMTP évite que des robots s'en servent pour écrire à des tiers depuis le compte Gmail.

### Turnstile (anti-robots, facultatif)

Le champ piège et la limite de 5 envois par heure et par IP restent toujours actifs. Pour ajouter
le widget Cloudflare Turnstile :

1. Cloudflare → Turnstile → *Add widget* : domaine `yvaltt.com`, mode *Managed*.
2. **Clé de site** (publique, lue au build) : dans `.env.production`, à la racine du dépôt
   (`NEXT_PUBLIC_TURNSTILE_SITE_KEY=…`), puis commit sur `dev` et avance de `main`.
3. **Clé secrète** : dans `web.env` (`TURNSTILE_SECRET_KEY=…`), sur le VPS.
4. Redéployer le nouveau commit de `main`.

Il faut les deux clés : avec une seule, il n'y a ni widget ni vérification. Le script de
Cloudflare ne se charge qu'au premier focus dans le formulaire. Sans JavaScript, le widget ne peut
pas tourner : un envoi est alors refusé et la page propose d'écrire directement. Turnstile envoie
des données du visiteur à Cloudflare : la mention sous le formulaire (`contact.fLegal`, dans
`messages/*.json`) devrait alors le dire.

## Activer l'assistant

Sans clé OpenAI, l'assistant répond en mode démonstration : des réponses préparées, tirées du
portfolio, avec leurs liens. Pour qu'il réponde à partir de tout le contenu du site :

1. **Projet OpenAI dédié** : sur platform.openai.com, créer un projet réservé au portfolio, lui
   fixer un plafond de dépense mensuel (*Limits*), puis créer une clé d'API dans ce projet. En cas
   de fuite, on révoque cette clé sans toucher au reste.
2. **Deux modèles**, à choisir dans la liste du projet :
   - `OPENAI_MODEL`, pour les réponses : un modèle rapide, sans raisonnement. La route coupe la
     réponse au bout de 20 s, et le visiteur attend devant le panneau ;
   - `OPENAI_EMBEDDING_MODEL`, pour la recherche : il transforme les extraits du site et la
     question en vecteurs.
3. **Secrets, sur le VPS** : ajouter ces lignes à `/opt/portfolio/prod/web.env` (root, droits 600),
   avec un éditeur, jamais par une commande qui afficherait les valeurs :
   ```
   OPENAI_API_KEY=<clé du projet OpenAI dédié>
   OPENAI_MODEL=<modèle des réponses>
   OPENAI_EMBEDDING_MODEL=<modèle d'embeddings>
   # Facultatif : questions par visiteur et par jour (par défaut : 20).
   # ASSISTANT_DAILY_LIMIT=20
   ```
   Il faut les trois premières : s'il en manque une, l'assistant reste en démonstration.
4. **Redéployer** le commit en ligne : même image, mais le conteneur est recréé avec la nouvelle
   configuration.
   ```bash
   ssh root@77.216.174.139 '/opt/portfolio/bin/deploy.sh <sha complet du commit en ligne>'
   ```
5. **Vérifier** : poser une question dans le panneau, sur https://yvaltt.com/fr. La première
   question après un redémarrage calcule l'index (environ 150 extraits du site, gardés en
   mémoire) : elle prend quelques secondes de plus. Le journal ne garde que des compteurs, sans
   question ni réponse :
   ```bash
   ssh root@77.216.174.139 'docker logs --since 1h portfolio-web 2>&1 | grep "assistant:"'
   ```
   `assistant: answered_openai` : réponse du modèle ; `answered_kb` : mode démonstration ;
   `error` ou `timeout` : appel refusé ou trop lent (clé, nom de modèle, plafond atteint ?).

**Inspecter l'index, en local** : `npm run assistant:index` liste les extraits que l'assistant
peut citer (identifiant, page source, début du texte). Avec une question,
`npm run assistant:index -- "Parle-moi de Solvilo"` montre les 5 extraits retenus et leur score
si la clé et les deux modèles sont dans `.env.local`, sinon la réponse de démonstration. Ajouter
`--locale en` pour l'anglais. La clé n'est jamais affichée.

**Limites, toujours actives** : 20 questions par visiteur et par jour (adresse IP hachée et
cookie), 300 caractères par question, 6 échanges d'historique. Le plafond de dépense du projet
OpenAI reste la garde ultime du coût. Les questions partent chez OpenAI (appel avec
`store: false`) : la mention sous le panneau (`assistant.aiNote`, dans `messages/*.json`) invite à
n'y mettre aucune information sensible.

## Mesure d'audience (Umami)

Les statistiques sont sur https://stats.yvaltt.com : un Umami auto-hébergé, sans cookies, donc sans
bandeau de consentement. Le site ne charge le script de mesure que si `.env.production` contient
l'identifiant du site (`NEXT_PUBLIC_UMAMI_WEBSITE_ID`), et ne mesure que le domaine yvaltt.com.

**Se connecter.** Le compte est `admin`. Son mot de passe a été tiré au hasard à l'installation ;
il est dans `/opt/umami/admin-password` (root, droits 600). Pour le lire, depuis ton PC :

```bash
ssh root@77.216.174.139 cat /opt/umami/admin-password
```

Conseil : active la double authentification dans ton profil Umami. Si tu changes le mot de passe
dans l'interface, mets aussi ce fichier à jour. `first-run.sh` ne sert qu'à l'installation : une
fois la double authentification active, il s'arrête sur une erreur 401 sans rien changer.

Ne change pas les valeurs de `/opt/umami/.env` : un nouvel `APP_SECRET` déconnecte tout le monde,
et une nouvelle `TWO_FACTOR_ENCRYPTION_KEY` rend inutilisable la double authentification déjà
configurée. Pour tout remettre sur un autre serveur, il faut une sauvegarde de la base *et* ce
fichier.

**Ne pas compter tes propres visites.** Sur yvaltt.com, dans la console du navigateur (F12) :
`localStorage.setItem('umami.disabled', '1')`, une fois par navigateur.

**Ce qui est mesuré.** Les pages vues, et ces événements, qui ne contiennent jamais un texte
saisi par le visiteur :

| Événement | Quand | Données |
|---|---|---|
| `contact_cta_click` | clic sur « Me contacter » | `location` : `header`, `menu` ou `article` |
| `contact_form_submit` | envoi du formulaire | `result` : `sent`, `invalid`, `rate` (trop d'envois) ou `unavailable` |
| `assistant_open` | ouverture de l'assistant | — |
| `assistant_question` | question posée | `via` : `suggestion` (avec `topic`, la suggestion choisie) ou `typed` |
| `cv_download` | clic sur le CV (dès qu'il est fourni) | `location` : `hero`, `about` ou `footer` |
| `lang_switch` | changement de langue | `from`, `to` |
| `case_study_open` | clic vers une étude de cas | `slug`, et `location` : `card`, `dialog`, `graph` ou `next` |

Le script n'active ni la capture des erreurs JavaScript ni les mesures de performance (options
`data-errors` et `data-performance`, laissées éteintes).

Umami ne compte pas les robots : les navigateurs sans interface et Lighthouse (audits) sont
ignorés. Un clic vers une ancre de la même page (« Me contacter » mène à `#travailler`) compte
comme une page vue de plus, ancre comprise : c'est le réglage par défaut d'Umami (l'option
`data-exclude-hash` du script le changerait).

**Limite connue : les visiteurs en IPv6.** Le réseau Docker `web` n'a pas d'IPv6 : Docker relaie
les connexions IPv6 par son proxy (`docker-proxy`), et Caddy, donc Umami et le site, ne voient
pour ces visiteurs que l'adresse interne `172.18.0.1`. Résultat : pas de pays pour eux, et ceux
qui ont le même navigateur comptent pour un seul visiteur. Les limites par adresse du formulaire
et de l'assistant sont aussi partagées entre tous les visiteurs en IPv6. Deux corrections
possibles, à décider : activer l'IPv6 sur le réseau `web` (il faut le recréer, ce qui coupe un
instant tous les services, n8n et dlmm compris), ou retirer les enregistrements AAAA chez
Cloudflare (le site ne répond alors plus qu'en IPv4).

### Umami sur le VPS

```
/opt/umami/
├── compose.yml          # Umami 3.5.1 et Postgres 16 (copie de deploy/umami/compose.yml)
├── .env                 # POSTGRES_PASSWORD, APP_SECRET, TWO_FACTOR_ENCRYPTION_KEY (root, 600)
├── admin-password       # mot de passe du compte admin (root, 600)
├── bin/                 # backup.sh, first-run.sh, first-run.mjs
└── backups/             # umami-<date UTC>.sql.gz : les 14 derniers dumps (root, 600)
```

Le conteneur `umami` est sur les réseaux `umami_internal` et `web` ; `umami-db` est seulement sur
`umami_internal`, sans accès à Internet. Aucun port n'est publié. Le pays vient de l'adresse du
visiteur (base GeoLite incluse dans l'image) : Umami ignore les en-têtes qu'un visiteur pourrait
écrire lui-même, pour l'adresse (`CLIENT_IP_HEADER`) comme pour le pays (`SKIP_LOCATION_HEADERS`).
Dans le Caddyfile :

```
stats.yvaltt.com {
	encode zstd gzip
	header Strict-Transport-Security "max-age=31536000"
	reverse_proxy umami:3000
}
```

Commandes courantes, depuis `/opt/umami` :

```bash
docker compose ps                          # état des deux conteneurs
docker compose logs --since 1h umami       # journal d'Umami
systemctl list-timers umami-backup.timer   # prochaine sauvegarde (chaque nuit vers 3 h 30)
systemctl start umami-backup.service       # sauvegarde immédiate
journalctl -u umami-backup.service -n 20   # résultat des dernières sauvegardes
```

**Mettre Umami à jour.** Lire les notes de version
(https://github.com/umami-software/umami/releases) et lancer une sauvegarde. Changer ensuite la
version de l'image dans `deploy/umami/compose.yml` et dans `/opt/umami/compose.yml`, puis lancer
`docker compose pull umami && docker compose up -d`. Umami migre sa base au démarrage.

**Restaurer une sauvegarde.** Cela remplace toutes les statistiques :

```bash
cd /opt/umami
docker compose stop umami
docker exec umami-db dropdb -U umami umami
docker exec umami-db createdb -U umami umami
gunzip -c backups/umami-<date>.sql.gz | docker exec -i umami-db psql -U umami -d umami -v ON_ERROR_STOP=1 -q
docker compose start umami
```

### Installation d'Umami

À refaire seulement sur un nouveau serveur :

1. Copier les fichiers :
   ```bash
   ssh root@77.216.174.139 'install -d -m 700 /opt/umami /opt/umami/bin'
   scp -p deploy/umami/compose.yml root@77.216.174.139:/opt/umami/
   scp -p deploy/umami/backup.sh deploy/umami/first-run.sh deploy/umami/first-run.mjs root@77.216.174.139:/opt/umami/bin/
   scp -p deploy/umami/umami-backup.service deploy/umami/umami-backup.timer root@77.216.174.139:/etc/systemd/system/
   ```
2. Créer `/opt/umami/.env` (root, droits 600), sans afficher les valeurs : `POSTGRES_PASSWORD` tiré
   par `openssl rand -hex 24`, `APP_SECRET` et `TWO_FACTOR_ENCRYPTION_KEY` par `openssl rand -hex 32`.
3. `cd /opt/umami && docker compose up -d`, puis attendre que les deux conteneurs soient `healthy`.
4. `bash /opt/umami/bin/first-run.sh` : remplace le mot de passe d'origine (`umami`), crée le site
   yvaltt.com et affiche son identifiant.
5. `systemctl daemon-reload && systemctl enable --now umami-backup.timer`.
6. Copier le Caddyfile, ajouter le bloc `stats.yvaltt.com`, lancer `caddy validate`, puis recharger
   Caddy (voir « Sur le VPS ») et vérifier n8n et dlmm. On n'ajoute ce bloc qu'après l'étape 4 :
   avant, le mot de passe d'origine serait exposé sur Internet.
7. Mettre l'identifiant du site dans `.env.production`, puis déployer le site.

## En-têtes de sécurité (CSP)

Le site pose lui-même ses en-têtes de sécurité : la politique de sécurité du contenu (CSP),
`X-Frame-Options: DENY`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` et
`Cross-Origin-Opener-Policy` (`src/lib/security-headers.ts`). Caddy n'ajoute que HSTS.

La CSP est calculée au build à partir de `.env.production` : elle n'autorise Umami et Turnstile
que s'ils y sont configurés. Une nouvelle clé de site Turnstile ou une autre adresse d'Umami
demande donc un nouveau build (commit sur `dev`, avance de `main`, déploiement).

Ne pose jamais de CSP dans Caddy : elle écraserait celle du site, ou s'y ajouterait (le
navigateur applique alors les deux), et ne suivrait plus `.env.production`.

## Sur le VPS

```
/opt/portfolio/
├── bin/deploy.sh, bin/lib.sh   # appelés par la clé GitHub (commande forcée)
├── .ssh/github_deploy          # clé de déploiement GitHub, en lecture seule (+ known_hosts_github)
├── src.git/                    # clone nu du dépôt (récupéré avec cette clé)
├── releases/<tag>/             # code d'un contenu (tag = 12 caractères du tree hash)
├── logs/                       # journal de chaque déploiement (30 jours)
└── prod/  web.env  current  previous
```

Le conteneur `portfolio-web` est sur le réseau `web`, sans port publié. Dans
`/opt/caddy/conf/Caddyfile`, le bloc `yvaltt.com` contient :

```
yvaltt.com {
	encode zstd gzip
	header Strict-Transport-Security "max-age=31536000"
	reverse_proxy portfolio-web:3000
}
```

Les autres en-têtes de sécurité viennent du site (voir « En-têtes de sécurité (CSP) »).

Pour revenir à la page d'attente, qui reste dans `/opt/caddy/site`, il suffit de remettre
`root * /srv/site` et `file_server` à la place de `reverse_proxy`. Il faut ensuite recharger
Caddy :

```bash
docker exec caddy caddy reload --config /etc/caddy/Caddyfile
```

Après chaque déploiement réussi, le script supprime :
- les releases et images que ne référencent plus `current` ou `previous` ;
- le cache de build Docker de plus de 7 jours ;
- les journaux de plus de 30 jours.

Codes de sortie de `deploy.sh` :

| Code | Signification |
|---|---|
| 0 | déployé |
| 2 | requête refusée |
| 3 | commit absent de `main` |
| 4 | environnement incomplet ou build impossible (rien n'a changé) |
| 5 | santé KO (retour arrière tenté) |
| 6 | verrou non obtenu |

## Installation initiale (faite le 5 décembre 2026)

À refaire seulement sur un nouveau serveur :

1. Créer l'arborescence `/opt/portfolio/{bin,logs,prod,releases}` et `.ssh` (droits 700), puis un
   `prod/web.env` vide (root, droits 600).
2. Donner au VPS l'accès en lecture au dépôt :
   - la clé `/opt/portfolio/.ssh/github_deploy` est déclarée dans GitHub comme clé de
     déploiement, en lecture seule ;
   - les clés d'hôte de GitHub sont dans `.ssh/known_hosts_github`, tirées de
     https://api.github.com/meta ;
   - le clone nu est dans `src.git`, avec un `core.sshCommand` qui utilise ces deux fichiers.
3. Installer les scripts :
   `scp -p deploy/vps/lib.sh deploy/vps/deploy.sh root@77.216.174.139:/opt/portfolio/bin/`.
4. Autoriser GitHub Actions à déployer : lancer `bash deploy/install-ci-key.sh` depuis ton PC,
   avec ta clé SSH chargée et `gh` connecté. Le relancer remplace la clé.
5. Ajouter le bloc Caddy décrit plus haut, puis recharger Caddy.
