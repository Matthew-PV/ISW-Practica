// Configuración de Express: seguridad, sesiones, API REST, páginas del frontend y errores.
// Capa: configuración de la aplicación (por encima de las rutas).
// Lo usan: server.js (para arrancarla) y las pruebas de tests/ (con supertest).
// Usa: routes/index.js (todas las rutas de la API) y repositories/shared/sesionStore.js
//      (dónde se guardan las sesiones).
//
// Recorrido de una petición: Express la pasa por cada `app.use` en el orden en que aparecen
// aquí. Primero las cabeceras de seguridad, luego se lee el JSON, y en la API (/api/...) se carga
// la sesión; el resto son archivos del frontend. Si algo lanza
// un error por el camino, salta directamente al manejador de errores del final.
//
// Se exporta sin arrancar el servidor para que las pruebas la usen directamente.
const path = require('node:path');
const express = require('express');
const helmet = require('helmet');
const session = require('express-session');
const apiRouter = require('./routes');
const sesionStore = require('./repositories/shared/sesionStore');

const app = express();

// Cabeceras de seguridad (helmet): política de contenido (CSP) que solo permite cargar scripts
// propios y los del CAPTCHA de Cloudflare, protección contra meter la web en un marco ajeno,
// y sin anunciar que usamos Express
const CLOUDFLARE_CAPTCHA = 'https://challenges.cloudflare.com';
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        // Scripts permitidos: los de nuestro propio servidor y el del CAPTCHA
        scriptSrc: ["'self'", CLOUDFLARE_CAPTCHA],
        // El CAPTCHA se dibuja dentro de un iframe de Cloudflare
        frameSrc: [CLOUDFLARE_CAPTCHA],
        // Imágenes: las propias (imagen por defecto), las subidas a Cloudinary, las teselas
        // del mapa (OpenStreetMap) y las fotos de lugares (Wikimedia)
        imgSrc: [
          "'self'",
          'data:',
          'https://res.cloudinary.com',
          'https://tile.openstreetmap.org',
          'https://upload.wikimedia.org',
        ],
      },
    },
    // El origen solo viaja entre páginas de PlanB («← Volver» de una experiencia); nunca a otros sitios
    referrerPolicy: { policy: 'same-origin' },
  }),
);

// Lee el cuerpo JSON de las peticiones y lo deja en req.body
app.use(express.json());

// Sesiones: se guardan en MySQL (sobreviven a los reinicios). La cookie solo lleva el
// identificador de sesión y JavaScript no puede leerla (httpOnly)
app.use(
  // Solo en la API: los archivos del frontend no necesitan sesión ni deben consultar la base
  '/api',
  session({
    store: sesionStore,
    // Clave con la que se firma la cookie, para que nadie pueda fabricar una (de .env)
    secret: process.env.SESSION_SECRET,
    // No vuelve a guardar la sesión en cada petición si no ha cambiado
    resave: false,
    // No crea sesión (ni cookie) hasta que se guarda algo en ella, es decir, hasta el login
    saveUninitialized: false,
    // sameSite 'lax': el navegador no envía la cookie en peticiones POST desde otras webs
    cookie: { httpOnly: true, sameSite: 'lax' },
  }),
);

// API REST (y 404 en JSON para cualquier ruta /api que no exista)
app.use('/api', apiRouter);
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Recurso no encontrado' });
});

// Páginas del frontend: cualquier petición que no sea de la API se busca como archivo
// dentro de la carpeta frontend/ (HTML, CSS, JS). La raíz "/" sirve frontend/index.html.
// Caché del navegador: las librerías e imágenes cambian poco; el CSS y el JS, con cada entrega,
// así que duran minutos. El HTML se revalida siempre
const FRONTEND = path.join(__dirname, '..', '..', 'frontend');
app.use(
  express.static(FRONTEND, {
    setHeaders: (res, archivo) => {
      const ruta = path.relative(FRONTEND, archivo);
      if (/^(vendor|img)[\\/]/.test(ruta)) res.set('Cache-Control', 'public, max-age=604800');
      else if (/\.(css|js)$/.test(ruta)) res.set('Cache-Control', 'public, max-age=300');
    },
  }),
);

// CS-76: si ninguna ruta ni archivo ha respondido, la dirección no existe: 404 con la página
// propia de PlanB en lugar del «Cannot GET» de Express. Las de /api ya respondieron arriba en JSON.
app.use((req, res) => {
  res.status(404).sendFile(path.join(FRONTEND, 'no-encontrada.html'));
});

// Manejador de errores: Express lo reconoce porque recibe 4 parámetros (err primero).
// Llegan aquí los errores lanzados en cualquier ruta, servicio o middleware.
// - los de express.json (JSON roto, cuerpo demasiado grande...) traen `type`: mensaje genérico en español;
// - los de crearError (src/errores.js) de cliente y el 503 esperado del proveedor se devuelven
//   con su código y mensaje; los demás fallos del servidor conservan el mensaje genérico;
// - el resto son fallos inesperados: se registran en consola y no se muestra su detalle al usuario.
// Express reconoce un manejador de errores por tener cuatro parámetros, aunque `next` no se use.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type && err.status < 500) {
    return res.status(err.status).json({ error: 'La petición no es válida' });
  }
  if (err.status < 500 || err.status === 503) {
    return res.status(err.status).json({ error: err.message });
  }
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
});

module.exports = app;
