# 🌱 VoluntALIA - Frontend

Este es el **frontend** de VoluntALIA, la aplicación de gestión de voluntarios.  
Construida con **React**, se conecta a la API de VoluntALIA para mostrar y administrar información de voluntarios de manera sencilla y rápida.

---

## 🚀 Tecnologías utilizadas
- React
- Typescript / TSX
- tailwindcss
- Axios para consumir la API

---

## ⚙️ Requisitos previos
Antes de iniciar, asegúrate de tener instalado:

1. [Node.js](https://nodejs.org/) (v24) 

---

## ⚙️ Instalación y ejecución

1. Instala las dependencias:
   ```bash
   npm install
   ```

2. Ejecuta la aplicación en modo desarrollo:
   ```bash
   npm run dev
   ```

3. Abre tu navegador en:
   ```
   http://localhost:8080
   ```
   (puerto configurado en `vite.config.ts`; usa el que indique tu terminal si lo has cambiado)

4. Comprobaciones antes de subir cambios (GitHub Actions repite las mismas en cada pull request y en `main`, ver `.github/workflows/ci.yml`):
   ```bash
   npm run lint
   npm run typecheck
   npm test
   npm run build
   ```

---

## 📌 Notas
- La sesión se renueva sola cuando caduca el token de acceso. Con "Remember me" se conserva al cerrar el navegador; sin marcarlo, dura lo que la pestaña.
- El restablecimiento de contraseña por correo necesita que la API tenga configurado el proveedor de correo.
- Asegúrate de que la **API de VoluntALIA** esté corriendo antes de usar el frontend para que pueda conectarse correctamente.
- La URL de la API se configura por entorno: `.env.development` (apunta directo a `http://localhost:4000`) y `.env.production` (usa la ruta relativa `/api`, que Nginx redirige al contenedor de la API — ver `nginx.conf`).

## 🚀 Despliegue completo con Docker

El `docker-compose.yml` de `voluntalia-api` levanta PostgreSQL, la API y esta web, que queda en `http://localhost:8081`. Los pasos están en su README.

El `docker-compose.yml` de este repositorio levanta solo la web, contra una API que ya esté en la red `voluntalia_net`. No uses los dos a la vez: comparten puerto.

---

