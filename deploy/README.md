# Déploiement du portfolio

Design : `docs/superpowers/specs/2026-12-04-portfolio-yvaltt-design.md`, § 5.11. La méthode est
celle de dlmm-agent, avec un seul environnement : la production, sur https://yvaltt.com.

## Branches

| Branche | Effet d'un push | Adresse |
|---|---|---|
| `dev` (et toute autre) | tests uniquement | — |
| `main` | tests → déploiement en **production** | https://yvaltt.com |

```bash
# travail local
git checkout dev && … && git push                         # tests seulement
# mise en production
git checkout main && git merge --ff-only dev && git push   # → yvaltt.com
```

Si les tests échouent, rien n'est déployé. Le VPS considère la nouvelle version en bonne santé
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
   # SMTP_FROM=<expéditeur, si différent de SMTP_USER : un alias vérifié dans Gmail>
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
