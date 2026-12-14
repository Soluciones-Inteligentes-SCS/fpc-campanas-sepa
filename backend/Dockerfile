# Backend FPC Campañas & SEPA
# Contexto de build: RAÍZ del monorepo (necesita backend/ y shared/)
#   docker build -f backend/Dockerfile .
FROM node:22-alpine

ENV NODE_ENV=production \
    PORT=4000 \
    FPC_DATA_DIR=/app/backend/data

WORKDIR /app/backend

COPY backend/package.json backend/package-lock.json ./
# tsx (runtime) y typescript (chequeo de tipos) son devDependencies
RUN npm ci --include=dev && npm cache clean --force

COPY shared /app/shared
COPY backend/tsconfig.json ./
COPY backend/src ./src
COPY backend/data ./data

# Falla el build si hay errores de tipos
RUN npx tsc --noEmit -p tsconfig.json \
 && chown -R node:node /app/backend/data

USER node
EXPOSE 4000
VOLUME ["/app/backend/data"]

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:4000/health || exit 1

# Con DATABASE_URL aplica la migración (idempotente) antes de arrancar; sin ella usa el modo JSON.
CMD ["sh", "-c", "if [ -n \"$DATABASE_URL\" ]; then ./node_modules/.bin/tsx src/db/migrate.ts || exit 1; fi; exec ./node_modules/.bin/tsx src/server.ts"]
