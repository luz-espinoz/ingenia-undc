# API GEDIPI / INGENIA UNDC (Express + PostgreSQL)
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist
# init.sql + migraciones (se aplican automáticamente al arrancar) y logo institucional para PDFs
COPY sql ./sql
COPY assets ./assets
# Montar un volumen persistente en /app/uploads
RUN mkdir -p uploads
EXPOSE 4000
CMD ["node", "dist/server.js"]
