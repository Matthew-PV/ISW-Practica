// CS-72, objetivo 3: criterio de validación completo, por HTTP y con MySQL real.
// Seguir y dejar de seguir cambian la cifra y la lista; que te sigan no cuenta; sin emails;
// todas las páginas sin repetir a nadie; cero y lista vacía, sin error, para quien no sigue a nadie.
// Se ejecuta con `npm run test:mysql`; crea y borra sus propios usuarios.
const request = require('supertest');
const app = require('../../src/app');
const { prisma, PASSWORD, crearUsuarios, borrarUsuarios } = require('../helpers/datosMysql');

jest.setTimeout(60000);

const OTROS = 22; // más de una página de 20
let u;
let otros;

beforeAll(async () => {
  const nombres = Array.from({ length: OTROS }, (_, i) => `p${i + 1}`);
  u = await crearUsuarios(['ana', 'bea', ...nombres]);
  otros = nombres.map((nombre) => u[nombre]);
});

afterAll(async () => {
  await borrarUsuarios(u);
  await prisma.$disconnect();
});

// Un navegador simulado con la sesión iniciada
async function entrar(usuario) {
  const cliente = request.agent(app);
  await cliente.post('/api/auth/login').send({ email: usuario.email, password: PASSWORD });
  return cliente;
}

const cuantosSigo = async (cliente) => (await cliente.get('/api/perfil/resumen')).body.seguidos;

test('quien no sigue a nadie ve un cero y una lista vacía, sin error', async () => {
  const ana = await entrar(u.ana);

  const resumen = await ana.get('/api/perfil/resumen');
  const lista = await ana.get('/api/perfil/seguidos');

  expect(resumen.status).toBe(200);
  expect(resumen.body.seguidos).toBe(0);
  expect(lista.status).toBe(200);
  expect(lista.body).toEqual({ personas: [], siguiente: null });
});

test('seguir sube la cifra y añade a la persona; dejar de seguir la baja y la quita; que te sigan no cuenta', async () => {
  const ana = await entrar(u.ana);
  const bea = await entrar(u.bea);

  // Bea sigue a Ana: para Ana no cuenta como alguien a quien sigue
  await bea.post('/api/seguimientos').send({ seguidoId: u.ana.id });
  expect(await cuantosSigo(ana)).toBe(0);

  // Ana sigue a Bea
  expect((await ana.post('/api/seguimientos').send({ seguidoId: u.bea.id })).status).toBe(201);
  expect(await cuantosSigo(ana)).toBe(1);
  const lista = (await ana.get('/api/perfil/seguidos')).body.personas;
  expect(lista.map((persona) => persona.id)).toEqual([u.bea.id]);
  expect(lista[0]).not.toHaveProperty('email');

  // Ana deja de seguir a Bea
  expect((await ana.delete(`/api/seguimientos/${u.bea.id}`)).status).toBe(204);
  expect(await cuantosSigo(ana)).toBe(0);
  expect((await ana.get('/api/perfil/seguidos')).body.personas).toEqual([]);

  await bea.delete(`/api/seguimientos/${u.ana.id}`);
});

test('con más de una página, «Cargar más» trae a todos una sola vez y la cifra coincide', async () => {
  const ana = await entrar(u.ana);
  for (const persona of otros) {
    await ana.post('/api/seguimientos').send({ seguidoId: persona.id });
  }

  const primera = (await ana.get('/api/perfil/seguidos')).body;
  const segunda = (await ana.get(`/api/perfil/seguidos?despuesDe=${primera.siguiente}`)).body;

  expect(primera.personas).toHaveLength(20);
  expect(segunda.siguiente).toBeNull();
  const ids = [...primera.personas, ...segunda.personas].map((persona) => persona.id);
  expect(ids).toHaveLength(OTROS);
  expect(new Set(ids)).toEqual(new Set(otros.map((persona) => persona.id)));
  expect(await cuantosSigo(ana)).toBe(OTROS);
});
