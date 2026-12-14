# Frontend FPC Campañas & SEPA (Vite + React, servido como sitio estático)
# Contexto de build: carpeta frontend/
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS build
WORKDIR /app
# URL pública del backend: se incrusta en el bundle en tiempo de build.
# Se acepta el nombre anterior (NEXT_PUBLIC_API_URL) para no cambiar la configuración del despliegue.
ARG VITE_API_URL
ARG NEXT_PUBLIC_API_URL
ENV VITE_API_URL=$VITE_API_URL \
    NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM nginx:1.27-alpine AS runner
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/ >/dev/null || exit 1
