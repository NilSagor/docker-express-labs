FROM node:26-alpine

ENV NODE_ENV=production \
    PORT=3000 \
    DATA_DIR=/data \
    CACHE_DIR=/cache

WORKDIR /app

# Dependency layer: cached unless package*.json changes
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Code layer: keep root-owned so runtime 'node' user cannot modify app source
COPY src ./src

# Pre-create data/cache mount points owned by 'node' so new named volumes inherit ownership
RUN mkdir -p /data /cache && chown -R node:node /data /cache

USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/health || exit 1

CMD ["node", "src/server.js"]