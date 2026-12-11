# Image de Le Nécessaire, construite à partir de `pnpm build` (sortie standalone).
# Le build se fait sur un poste ou en CI, jamais sur le VPS : il lui manquerait
# de la mémoire. Voir deploy/README.md.
FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000 DATA_DIR=/data
COPY --chown=node:node .next/standalone ./
COPY --chown=node:node .next/static ./.next/static
# Remplissage des démonstrations, lancé chaque nuit par deploy/vps/bin/reset-demos.sh.
COPY --chown=node:node demo/photos ./demo/photos
# Le volume des médias hérite de ce propriétaire à sa création.
RUN mkdir /data && chown node:node /data
USER node
EXPOSE 3000
CMD ["node", "server.js"]
