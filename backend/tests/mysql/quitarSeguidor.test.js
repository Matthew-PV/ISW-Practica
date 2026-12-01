// CS-77: quitar a un seguidor con MySQL real. Beatriz deja de salir en los seguidores de Ana, el
// contador baja en uno y Ana deja de salir entre los seguidos de Beatriz; el resto no cambia.
// Se ejecuta con `npm run test:mysql`; crea y borra sus datos.
const request = require('supertest');
const app = require('../../src/app');
const { PASSWORD, prisma, crearUsuarios, borrarUsuarios } = require('../helpers/datosMysql');

jest.setTimeout(30000);

let u;

async function entrar(usuario) {
  const agente = request.agent(app);
  const login = await agente
    .post('/api/auth/login')
    .send({ email: usuario.email, password: PASSWORD });
  expect(login.status).toBe(200);
  return agente;
}

beforeAll(async () => {
  u = await crearUsuarios(['ana', 'bea', 'carlos']);
});

afterAll(async () => {
  await borrarUsuarios(u);
  await prisma.$disconnect();
});

test('quitar un seguidor actualiza sus listas y contadores, y solo afecta a ese seguimiento', async () => {
  await prisma.seguimiento.createMany({
    data: [
      { seguidorId: u.bea.id, seguidoId: u.ana.id },
      { seguidorId: u.carlos.id, seguidoId: u.ana.id },
      { seguidorId: u.ana.id, seguidoId: u.bea.id },
    ],
  });
  const ana = await entrar(u.ana);
  const bea = await entrar(u.bea);

  const res = await ana.delete(`/api/seguimientos/seguidores/${u.bea.id}`);

  expect(res.status).toBe(204);
  const seguidoresAna = (await ana.get('/api/perfil/seguidores')).body;
  expect(seguidoresAna.personas.map((p) => p.id)).toEqual([u.carlos.id]);
  expect((await ana.get('/api/perfil/resumen')).body.seguidores).toBe(1);
  expect((await bea.get('/api/perfil/seguidos')).body.personas.map((p) => p.id)).toEqual([]);
  // Lo que Ana sigue a Beatriz no cambia
  expect((await ana.get('/api/perfil/seguidos')).body.personas.map((p) => p.id)).toEqual([
    u.bea.id,
  ]);

  expect((await ana.delete(`/api/seguimientos/seguidores/${u.bea.id}`)).status).toBe(404);
});
