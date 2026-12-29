ARG BASE_IMAGE=node:24-alpine
FROM ${BASE_IMAGE}

ARG APP_VERSION=0.0.0
ARG BUILD_NOTE=none

ENV NODE_ENV=production \
    PORT=3000 \
    APP_VERSION=${APP_VERSION}

WORKDIR /app

# dependency layer: only changes when package files change
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# code layer: changes often, so it comes last
COPY server.js ./
RUN echo "build note: ${BUILD_NOTE}"

USER node
EXPOSE 3000

ENTRYPOINT ["node"]
CMD ["server.js"]