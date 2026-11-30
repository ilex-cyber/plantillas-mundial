# Plantillas Mundial · una sola imagen con la API Express y el React compilado.
# La misma imagen se usa en Docker Compose (local) y en Render (produccion).

# Etapa 1: compilar el frontend
FROM node:24-alpine AS web
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Etapa 2: API con dependencias de produccion y el frontend ya compilado
FROM node:24-alpine
ENV NODE_ENV=production
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY backend/src ./src
COPY backend/scripts ./scripts
COPY --from=web /app/frontend/dist /app/frontend/dist
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://127.0.0.1:${PORT:-4000}/api/salud > /dev/null || exit 1
CMD ["node", "src/server.js"]
