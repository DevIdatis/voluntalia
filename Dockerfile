# Etapa 1: build de la app con Node
FROM node:24-alpine AS build

WORKDIR /app

# package.json y lock primero, para aprovechar la caché de Docker
COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# Etapa 2: imagen final con Nginx
FROM nginx:1.30-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
