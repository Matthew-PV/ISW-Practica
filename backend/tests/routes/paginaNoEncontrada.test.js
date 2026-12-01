// CS-76, objetivo 1: las direcciones que no existen fuera de /api responden 404 con la página
// propia de PlanB (frontend/404.html); la API sigue con su 404 en JSON.
const request = require('supertest');
const app = require('../../src/app');

test('una página que no existe responde 404 con la página propia de PlanB, en HTML', async () => {
  const res = await request(app).get('/paginas/no-existe.html');

  expect(res.status).toBe(404);
  expect(res.headers['content-type']).toMatch(/text\/html/);
  expect(res.text).toContain('Página no encontrada');
  expect(res.text).not.toContain('Cannot GET');
});

test('cualquier otra dirección que no existe también muestra la página propia', async () => {
  const res = await request(app).get('/esto/tampoco/existe');

  expect(res.status).toBe(404);
  expect(res.text).toContain('Página no encontrada');
});

test('la API sigue respondiendo 404 en JSON', async () => {
  const res = await request(app).get('/api/no-existe');

  expect(res.status).toBe(404);
  expect(res.body).toEqual({ error: 'Recurso no encontrado' });
});

test('las páginas que existen no cambian', async () => {
  await request(app).get('/').expect(200);
  await request(app).get('/paginas/cuenta/perfil.html').expect(200);
});
