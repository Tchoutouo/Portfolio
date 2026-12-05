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
