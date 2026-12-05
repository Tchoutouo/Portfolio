# Image de production du portfolio : Next.js en sortie autonome (standalone), Node 24,
# utilisateur non root. Construite sur le VPS par deploy/vps/deploy.sh (voir deploy/README.md).

# --- Dépendances (devDependencies comprises : TypeScript, Tailwind… servent au build).
FROM node:24-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# --- Build : pages précalculées ; en production, les contenus manquants sont masqués.
FROM node:24-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# --- Exécution : le serveur autonome, ses fichiers statiques et public/, rien d'autre.
FROM node:24-slim AS run
WORKDIR /app
# HOSTNAME=0.0.0.0 : écoute sur toutes les interfaces, car Caddy arrive par le réseau « web ».
# Avec cette valeur, les adresses anglaises réécrites (/en/projects → /en/projets) restent
# internes au serveur, quel que soit l'en-tête Host.
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
# Seul dossier où le serveur écrit : le cache des images optimisées (tmpfs sur le VPS).
RUN mkdir -p .next/cache && chown node:node .next/cache
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --start-interval=2s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "server.js"]
