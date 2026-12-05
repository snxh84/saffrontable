# syntax=docker/dockerfile:1
# =============================================================================
# UNIFIED single-origin image: Express serves /api + built SPA + /uploads.
# Build context = saffron-table/  (docker build -t saffron-table .)
# Run:  docker run -p 5050:5050 --env-file server/.env saffron-table
# =============================================================================

# ---------- Stage 1: build client ----------
FROM node:22-alpine AS client-build
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# ---------- Stage 2: production server ----------
FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=5050

# server deps (omit dev)
COPY server/package*.json ./server/
RUN cd server && npm ci --omit=dev

COPY server/ ./server/
COPY --from=client-build /app/client/dist ./client/dist

# uploads volume target
RUN mkdir -p /app/server/uploads && chown -R node:node /app
USER node

EXPOSE 5050
HEALTHCHECK CMD wget -qO- http://127.0.0.1:5050/api/health || exit 1

# note: server expects client/dist at ../client/dist relative to server/src
CMD ["node", "server/src/index.js"]
