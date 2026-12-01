// Rutas del perfil de usuario, bajo /api/perfil.
// Capa: rutas (routes).
// Lo usa: routes/index.js.
// Usa: services/perfilService.js (la lógica), middlewares/sesionMiddleware.js (exigir sesión)
//      middlewares/fotoMiddleware.js (recibir el archivo de la foto) y
//      middlewares/limitesMiddleware.js (límite de intentos al cambiar la contraseña).
//
// Todas trabajan sobre el perfil propio: el id del usuario sale siempre de la sesión, nunca
// de la petición, así que nadie puede consultar ni cambiar el perfil de otro.
// Los errores de las rutas async los recoge el manejador de errores de app.js (Express 5).
const express = require('express');
const perfilService = require('../services/perfilService');
const { requiereSesion } = require('../middlewares/sesionMiddleware');
const { recibirFoto } = require('../middlewares/fotoMiddleware');
const { limiteCambioPassword } = require('../middlewares/limitesMiddleware');

const router = express.Router();

// Todas las rutas del perfil exigen sesión iniciada
router.use(requiereSesion);

// GET /api/perfil → perfilService.obtenerPerfilPropio
// Devuelve el perfil del usuario con la sesión iniciada:
// { id, nombreUsuario, email, foto, ciudad }, o 401 si no hay sesión
router.get('/', async (req, res) => {
  const perfil = await perfilService.obtenerPerfilPropio(req.session.usuarioId);
  res.json(perfil);
});

// PUT /api/perfil → perfilService.actualizarPerfilPropio
// Actualiza nombreUsuario y/o ciudad del usuario con la sesión iniciada.
// Cuerpo: { nombreUsuario?, ciudad? } (los campos que no llegan no cambian).
// Responde con el perfil ya actualizado, o 400 si algún dato no es válido.
router.put('/', async (req, res) => {
  const perfil = await perfilService.actualizarPerfilPropio(req.session.usuarioId, req.body ?? {});
  res.json(perfil);
});

// PUT /api/perfil/foto → perfilService.actualizarFotoPropia
// Sube la foto de perfil (formulario multipart, campo `foto`: JPG, PNG
// o WebP de hasta 5 MB) y devuelve el perfil con la URL nueva.
// Primero recibirFoto deja el archivo en req.file; después el servicio lo valida y lo sube.
router.put('/foto', recibirFoto, async (req, res) => {
  const perfil = await perfilService.actualizarFotoPropia(req.session.usuarioId, req.file);
  res.json(perfil);
});

// GET /api/perfil/resumen → perfilService.obtenerResumenRelaciones
// Número de amigos y de seguidores del usuario de la sesión y de personas a las que sigue
// (CS-72): { amigos, seguidores, seguidos }.
router.get('/resumen', async (req, res) => {
  const resumen = await perfilService.obtenerResumenRelaciones(req.session.usuarioId);
  res.json(resumen);
});

// GET /api/perfil/amigos?despuesDe=57&limite=20 → perfilService.listarAmigosPropios
// Una página de los amigos del usuario de la
// sesión: { personas, siguiente }. Sin `despuesDe` empieza por el principio; sin `limite`, 20.
// 400 si no son válidos.
router.get('/amigos', async (req, res) => {
  const { despuesDe, limite } = req.query;
  const amigos = await perfilService.listarAmigosPropios(req.session.usuarioId, {
    despuesDe,
    limite,
  });
  res.json(amigos);
});

// GET /api/perfil/seguidores?despuesDe=57&limite=20 → perfilService.listarSeguidoresPropios
// Igual que /amigos, con quienes siguen al usuario.
router.get('/seguidores', async (req, res) => {
  const { despuesDe, limite } = req.query;
  const seguidores = await perfilService.listarSeguidoresPropios(req.session.usuarioId, {
    despuesDe,
    limite,
  });
  res.json(seguidores);
});

// GET /api/perfil/seguidos?despuesDe=57&limite=20 → perfilService.listarSeguidosPropios
// CS-72: igual que /seguidores, con las personas a las que sigue el usuario.
router.get('/seguidos', async (req, res) => {
  const { despuesDe, limite } = req.query;
  const seguidos = await perfilService.listarSeguidosPropios(req.session.usuarioId, {
    despuesDe,
    limite,
  });
  res.json(seguidos);
});
// PUT /api/perfil/password → perfilService.cambiarPassword
// CS-64: cambia la contraseña. Cuerpo: { actual, nueva }.
// 204 si se cambia; 400 si faltan datos, la actual no es correcta o la nueva no cumple los
// requisitos; 429 tras demasiados intentos fallidos.
router.put('/password', limiteCambioPassword, async (req, res) => {
  await perfilService.cambiarPassword(req.session.usuarioId, req.body);
  res.status(204).send();
});

module.exports = router;
