# Web GEDIPI / INGENIA UNDC (Vite + React servido por Nginx)
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
# Variables leídas en tiempo de build (en Dokploy: "Build-time Arguments")
ARG VITE_API_URL=/api
ARG VITE_GOOGLE_CLIENT_ID=
ENV VITE_API_URL=$VITE_API_URL \
    VITE_GOOGLE_CLIENT_ID=$VITE_GOOGLE_CLIENT_ID
RUN npm run build

FROM nginx:1.27-alpine
# URL interna de la API en la red de Dokploy, p. ej. http://ingenia-api-xxxx:4000
ENV API_UPSTREAM=http://api:4000
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
