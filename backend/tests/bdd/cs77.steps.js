// Pasos de cs77-gestion-y-notificaciones.feature (CS-77): borrar planes y valoraciones, quitar
// seguidores y notificaciones. Con MySQL real; cada escenario crea sus usuarios y los borra al terminar.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { Given, When, Then, After } = require('@cucumber/cucumber');
const request = require('supertest');
const bcrypt = require('bcrypt');

process.env.SESSION_SECRET ??= 'clave-local-exclusiva-para-bdd';

const app = require('../../src/app');
const prisma = require('../../src/repositories/shared/prisma');

const PASSWORD = 'Correcta123';

async function crearUsuario(mundo, prefijo) {
  const nombreUsuario = `bdd77_${prefijo}_${crypto.randomBytes(5).toString('hex')}`;
  const usuario = await prisma.usuario.create({
    data: {
      nombreUsuario,
      email: `${nombreUsuario}@prueba.local`,
      passwordHash: await bcrypt.hash(PASSWORD, 4),
    },
  });
  mundo.cs77Ids.push(usuario.id);
  const agente = request.agent(app);
  const login = await agente
    .post('/api/auth/login')
    .send({ email: usuario.email, password: PASSWORD });
  assert.equal(login.status, 200, `Error de login: ${JSON.stringify(login.body)}`);
  return { usuario, agente };
}

Given('que Ana y Beatriz han iniciado sesión para CS-77', async function () {
  this.cs77Ids = [];
  this.cs77Ana = await crearUsuario(this, 'ana');
  this.cs77Beatriz = await crearUsuario(this, 'bea');
});

Given('que Ana tiene un plan que Beatriz ha valorado para CS-77', async function () {
  const ciudad = await prisma.ciudad.findFirst({ orderBy: { id: 'asc' } });
  assert.ok(ciudad, 'No hay ciudades cargadas en MySQL local');
  const creada = await this.cs77Ana.agente.post('/api/experiencias').send({
    titulo: `Plan BDD ${crypto.randomBytes(4).toString('hex')}`,
    descripcion: 'Plan temporal para probar el borrado',
    ciudadId: ciudad.id,
    visibilidad: 'PUBLICA',
  });
  assert.equal(creada.status, 201, JSON.stringify(creada.body));
  this.cs77Plan = creada.body;
  const valorada = await this.cs77Beatriz.agente
    .put(`/api/experiencias/${this.cs77Plan.id}/valoracion`)
    .send({ puntuacion: 4, comentario: 'Muy bien' });
  assert.equal(valorada.status, 201, JSON.stringify(valorada.body));
});

Given('que Beatriz sigue a Ana para CS-77', async function () {
  const res = await this.cs77Beatriz.agente
    .post('/api/seguimientos')
    .send({ seguidoId: this.cs77Ana.usuario.id });
  assert.equal(res.status, 201, JSON.stringify(res.body));
});

When('Ana quita a Beatriz de sus seguidores para CS-77', async function () {
  this.cs77Respuesta = await this.cs77Ana.agente.delete(
    `/api/seguimientos/seguidores/${this.cs77Beatriz.usuario.id}`,
  );
});

Then(
  'Ana tiene {int} seguidores y Beatriz ya no ve a Ana entre sus seguidos para CS-77',
  async function (total) {
    const resumen = await this.cs77Ana.agente.get('/api/perfil/resumen');
    assert.equal(resumen.body.seguidores, total);
    const seguidos = await this.cs77Beatriz.agente.get('/api/perfil/seguidos');
    assert.deepEqual(seguidos.body.personas, []);
  },
);

Given('que Beatriz ha enviado una solicitud de amistad a Ana para CS-77', async function () {
  const res = await this.cs77Beatriz.agente
    .post('/api/amistades')
    .send({ destinatarioId: this.cs77Ana.usuario.id });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  this.cs77Solicitud = res.body;
});

When('Ana acepta la solicitud de Beatriz para CS-77', async function () {
  this.cs77Respuesta = await this.cs77Ana.agente
    .patch(`/api/amistades/${this.cs77Solicitud.id}`)
    .send({ aceptar: true });
});

When('Ana rechaza la solicitud de Beatriz para CS-77', async function () {
  this.cs77Respuesta = await this.cs77Ana.agente
    .patch(`/api/amistades/${this.cs77Solicitud.id}`)
    .send({ aceptar: false });
});

Then('Ana tiene {int} solicitudes pendientes para CS-77', async function (total) {
  const res = await this.cs77Ana.agente.get('/api/amistades/solicitudes');
  assert.equal(res.status, 200);
  assert.equal(res.body.length, total);
});

When('Ana borra su plan para CS-77', async function () {
  this.cs77Respuesta = await this.cs77Ana.agente.delete(`/api/experiencias/${this.cs77Plan.id}`);
});

When('Beatriz intenta borrar el plan de Ana para CS-77', async function () {
  this.cs77Respuesta = await this.cs77Beatriz.agente.delete(
    `/api/experiencias/${this.cs77Plan.id}`,
  );
});

When('Beatriz borra su valoración para CS-77', async function () {
  this.cs77Respuesta = await this.cs77Beatriz.agente.delete(
    `/api/experiencias/${this.cs77Plan.id}/valoracion`,
  );
});

When('Ana intenta borrar su valoración para CS-77', async function () {
  this.cs77Respuesta = await this.cs77Ana.agente.delete(
    `/api/experiencias/${this.cs77Plan.id}/valoracion`,
  );
});

Then(
  'el plan tiene {int} valoraciones y Beatriz ya no ve la suya para CS-77',
  async function (total) {
    const resumen = await this.cs77Beatriz.agente.get(
      `/api/experiencias/${this.cs77Plan.id}/resumen`,
    );
    assert.equal(resumen.body.total, total);
    const mia = await this.cs77Beatriz.agente.get(
      `/api/experiencias/${this.cs77Plan.id}/valoracion`,
    );
    assert.equal(mia.body, null);
  },
);

Then('Beatriz puede volver a valorar el plan para CS-77', async function () {
  const res = await this.cs77Beatriz.agente
    .put(`/api/experiencias/${this.cs77Plan.id}/valoracion`)
    .send({ puntuacion: 2 });
  assert.equal(res.status, 201);
});

Then('la respuesta de CS-77 es {int}', function (estado) {
  assert.equal(this.cs77Respuesta.status, estado, JSON.stringify(this.cs77Respuesta.body));
});

Then('el plan y sus valoraciones ya no existen en MySQL para CS-77', async function () {
  assert.equal(await prisma.experiencia.count({ where: { id: this.cs77Plan.id } }), 0);
  assert.equal(await prisma.valoracion.count({ where: { experienciaId: this.cs77Plan.id } }), 0);
});

Then('el plan y sus valoraciones siguen existiendo en MySQL para CS-77', async function () {
  assert.equal(await prisma.experiencia.count({ where: { id: this.cs77Plan.id } }), 1);
  assert.equal(await prisma.valoracion.count({ where: { experienciaId: this.cs77Plan.id } }), 1);
});

Then('el plan no aparece en la lista de planes de Ana para CS-77', async function () {
  const nombre = this.cs77Ana.usuario.nombreUsuario;
  const lista = await this.cs77Ana.agente.get(`/api/experiencias?autor=${nombre}`);
  assert.equal(lista.status, 200);
  assert.equal(
    lista.body.experiencias.some((e) => e.id === this.cs77Plan.id),
    false,
  );
});

Then('el enlace del plan responde 404 {string} para CS-77', async function (mensaje) {
  const res = await this.cs77Beatriz.agente.get(`/api/experiencias/${this.cs77Plan.id}`);
  assert.equal(res.status, 404);
  assert.equal(res.body.error, mensaje);
});

After(async function () {
  const ids = this.cs77Ids;
  if (!ids?.length) return;
  const suyos = { in: ids };
  await prisma.valoracion.deleteMany({
    where: { OR: [{ usuarioId: suyos }, { experiencia: { autorId: suyos } }] },
  });
  await prisma.amistad.deleteMany({
    where: { OR: [{ solicitanteId: suyos }, { destinatarioId: suyos }] },
  });
  await prisma.seguimiento.deleteMany({
    where: { OR: [{ seguidorId: suyos }, { seguidoId: suyos }] },
  });
  await prisma.experiencia.deleteMany({ where: { autorId: suyos } });
  await prisma.usuario.deleteMany({ where: { id: suyos } });
});
