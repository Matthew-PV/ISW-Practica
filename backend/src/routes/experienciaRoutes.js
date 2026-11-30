// Rutas de las experiencias, bajo /api/experiencias: buscar (CS-10), listar las de un autor (CS-44), leer
// una (CS-30), crear (CS-49), editar (CS-57), borrar (CS-77) y las opciones del formulario (CS-55, CS-56).
// Capa: rutas (routes).
// Lo usa: routes/index.js.
// Usa: services/experienciaService.js (la lógica) y middlewares/sesionMiddleware.js (exigir sesión).
//
// Los errores de las rutas async los recoge el manejador de errores de app.js (Express 5).
const express = require('express');
const experienciaService = require('../services/experienciaService');
const { idDeUrl } = require('../services/shared/identificadores');
const { requiereSesion } = require('../middlewares/sesionMiddleware');

const router = express.Router();

// GET /api/experiencias?autor=ana&despuesDe=57&limite=10 → experienciaService.listarDeAutor
// CS-44: las experiencias de un usuario
// que puede ver el de la sesión, por páginas: { experiencias, siguiente }.
// GET /api/experiencias?texto=&ciudadId=&categoria=&momento=&amigos=&minimo=&tarifaMax=&duracionMax=&despuesDe=&limite=
// → experienciaService.buscar. CS-10: sin `autor`, busca entre todas las que puede ver.
router.get('/', requiereSesion, async (req, res) => {
  const { autor, despuesDe, limite } = req.query;
  if (autor === undefined) {
    res.json(await experienciaService.buscar(req.session.usuarioId, req.query));
    return;
  }
  res.json(
    await experienciaService.listarDeAutor(req.session.usuarioId, autor, { despuesDe, limite }),
  );
});

// GET /api/experiencias/opciones → experienciaService.listarOpciones
// CS-55 y CS-56: { categorias, momentos } que admite el formulario. Público, como el catálogo de
// ciudades. Va antes de /:id para que «opciones» no se lea como un identificador.
router.get('/opciones', (req, res) => {
  res.set('Cache-Control', 'public, max-age=3600').json(experienciaService.listarOpciones());
});

// GET /api/experiencias/:id → experienciaService.obtenerExperiencia
// Una experiencia concreta si el usuario de la sesión puede verla.
router.get('/:id', requiereSesion, async (req, res) => {
  const experienciaId = idDeUrl(req.params.id);
  const experiencia = await experienciaService.obtenerExperiencia(
    req.session.usuarioId,
    experienciaId,
  );
  res.json(experiencia);
});

// POST /api/experiencias → experienciaService.crearExperiencia
// Crea una experiencia cuyo autor es el usuario de la sesión (201),
// o 400 si los datos no son válidos.
// Cuerpo: { titulo, descripcion, ciudadId, tipo?, momentos?, visibilidad? }.
// Responde con la experiencia creada, incluida su ciudad.
router.post('/', requiereSesion, async (req, res) => {
  const experiencia = await experienciaService.crearExperiencia(req.session.usuarioId, req.body);
  res.status(201).json(experiencia);
});

// PATCH /api/experiencias/:id → experienciaService.editarExperiencia
// Edita una experiencia existente.
// Solo puede editarla su propio autor.
router.patch('/:id', requiereSesion, async (req, res) => {
  const experienciaId = idDeUrl(req.params.id);

  const experiencia = await experienciaService.editarExperiencia(
    req.session.usuarioId,
    experienciaId,
    req.body,
  );

  res.status(200).json(experiencia);
});

// DELETE /api/experiencias/:id → experienciaService.borrarExperiencia
// CS-77: borra un plan propio y sus valoraciones (204). Solo su autor.
router.delete('/:id', requiereSesion, async (req, res) => {
  await experienciaService.borrarExperiencia(req.session.usuarioId, idDeUrl(req.params.id));
  res.status(204).send();
});

module.exports = router;
