# CineBit

Proyecto desarrollado para la asignatura **Desarrollo Web**, Universidad Diego Portales, segundo semestre 2026.

**Profesor:** Marcos Fantoval

## Descripción

**CineBit** es una plataforma web orientada al descubrimiento y opinión de películas. Su objetivo es ofrecer un catálogo cómodo e intuitivo donde los usuarios puedan encontrar información sobre una película, revisar su valoración, guardar sus favoritas y compartir sus propias reseñas.

El proyecto comenzó como una aplicación construida principalmente con HTML y CSS. Durante el semestre fue evolucionando hacia una aplicación web completa, migrando primero a **React** y posteriormente incorporando un backend propio con **Express** y persistencia de datos mediante **MongoDB**.

Actualmente el frontend, la API y la base de datos trabajan de forma integrada.

## Tecnologías utilizadas

### Frontend

- React
- JavaScript / JSX
- CSS
- Vite
- Material Symbols

### Backend

- Node.js
- Express
- Mongoose
- MongoDB
- express-session
- connect-mongo
- Argon2
- express-rate-limit

### Herramientas

- npm
- Git
- GitHub
- TMDB API
- AWS / Nginx para despliegue

## Arquitectura general

CineBit se divide en tres partes principales:

```text
React
  │
  │ solicitudes HTTP / JSON
  ▼
Express API
  │
  │ Mongoose
  ▼
MongoDB
```

**React** se encarga de la interfaz y de representar los cambios realizados por el usuario.

**Express** contiene la lógica del servidor, validaciones, autenticación, autorización y operaciones CRUD.

**MongoDB** almacena de forma persistente las películas, usuarios, reseñas, favoritos y sesiones.

## Estructura del proyecto

```text
CinebitWeb/
│
├── backend/
│   ├── server.mjs
│   ├── pelicula.mjs
│   ├── usuario.mjs
│   ├── comentario.mjs
│   ├── seeds/
│   ├── .env.example
│   └── package.json
│
├── cinemarcos-react/
│   ├── src/
│   │   ├── components/
│   │   ├── Pages/
│   │   ├── Styles/
│   │   └── Images/
│   ├── public/
│   ├── vite.config.js
│   └── package.json
│
├── Pruebas/
│   ├── pruebas_cinebit.txt
│   └── capturas de pruebas
│
└── README.md
```

## Requisitos

Para ejecutar el proyecto localmente se necesita:

- Node.js
- npm
- Una conexión a MongoDB
- Git, en caso de clonar el repositorio

## Instalación

Clonar el repositorio:

```bash
git clone https://github.com/AlnsoDevv/CinebitWeb.git
cd CinebitWeb
```

### 1. Backend

Entrar a la carpeta del backend e instalar las dependencias:

```bash
cd backend
npm install
```

Crear un archivo `.env` a partir de `.env.example`:

```bash
cp .env.example .env
```

Configurar las variables necesarias:

```env
MONGODB_URI=tu_conexion_a_mongodb
SESSION_SECRET=tu_clave_de_sesion
PORT=3000
```

Para los scripts que cargan información desde TMDB también se puede agregar:

```env
TMDB_TOKEN=tu_token_de_tmdb
```

Los valores reales del archivo `.env` no deben subirse al repositorio.

Iniciar el servidor:

```bash
node server.mjs
```

Por defecto la API queda disponible en:

```text
http://localhost:3000
```

### 2. Frontend

En otra terminal:

```bash
cd cinemarcos-react
npm install
npm run dev
```

Vite ejecuta la aplicación localmente en:

```text
http://localhost:5173
```

Durante el desarrollo, Vite redirige las solicitudes realizadas a `/api` hacia el backend ejecutado en el puerto `3000`.

## Usuarios y sesiones

Los usuarios pueden registrarse utilizando correo y contraseña.

Las contraseñas no se almacenan directamente en la base de datos. Antes de ser guardadas son procesadas mediante **Argon2**.

Después del inicio de sesión, el servidor mantiene una sesión asociada al usuario. Estas sesiones también se almacenan utilizando MongoDB, permitiendo recuperar la identidad del usuario al recargar la aplicación.

El sistema diferencia dos roles:

- **usuario:** puede explorar películas, agregar favoritos, calificar y publicar o eliminar sus propias reseñas.
- **admin:** además puede acceder al panel de administración y realizar operaciones restringidas sobre usuarios y películas.

La autorización se valida en el backend y no depende únicamente de ocultar elementos de la interfaz.

## Películas y reseñas

Cada película almacena información como:

- título;
- géneros;
- año;
- póster;
- tráiler;
- descripción;
- rating.

Las reseñas contienen un texto y una calificación entre **1 y 5 estrellas**.

Cuando se agrega o elimina una reseña, el backend vuelve a calcular el rating promedio de la película correspondiente.

Parte de la información utilizada para poblar el catálogo se obtiene mediante **The Movie Database (TMDB)**.

## Pruebas

El proyecto incluye pruebas manuales realizadas directamente contra la API para comprobar los principales comportamientos de la aplicación.

Entre los casos comprobados se encuentran:

- recuperación de una sesión activa;
- cierre de sesión;
- rechazo de acceso sin autenticación (`401`);
- rechazo de operaciones sin permisos (`403`);
- rechazo de datos inválidos (`400`);
- creación de películas (`201`);
- modificación de películas (`200`);
- eliminación de películas (`204`);
- conservación del mismo `_id`;
- persistencia de los cambios después de reiniciar Express.

Las evidencias y resultados se encuentran en:

```text
Pruebas/
```

El archivo `Pruebas/pruebas_cinebit.txt` contiene el detalle de los casos realizados y las capturas asociadas.

## Datos y persistencia

La aplicación utiliza **MongoDB** como base de datos y **Mongoose** para definir los modelos y realizar las operaciones sobre las colecciones.

Las principales entidades almacenadas son:

- películas;
- usuarios;
- comentarios o reseñas;
- sesiones.

Los cambios realizados mediante la API permanecen almacenados incluso después de reiniciar el servidor.

## Despliegue

El proyecto está preparado para ejecutarse públicamente con el frontend de React, la API de Express y MongoDB trabajando de forma integrada.

**Repositorio:**  
https://github.com/AlnsoDevv/CinebitWeb

**URL pública:**  
`AGREGAR URL HTTPS FINAL`

## Integrantes

- Alonso Quilapán
- Felipe Salinas
- José Tiu

## Créditos

CineBit es un proyecto académico desarrollado para la asignatura **Desarrollo Web** de la Universidad Diego Portales.

La información utilizada para complementar el catálogo de películas se apoya en la API de **The Movie Database (TMDB)**.

> This product uses the TMDB API but is not endorsed or certified by TMDB.

---

**CineBit · 2026**
