// CS-77: borrar mi valoración con MySQL real: desaparece de las listas, la media y el total se
// recalculan y se puede volver a valorar. Se ejecuta con `npm run test:mysql`; crea y borra sus datos.
const request = require('supertest');
const app = require('../../src/app');
const {
  PASSWORD,
  prisma,
  crearUsuarios,
  crearExperiencia,
  borrarUsuarios,
} = require('../helpers/datosMysql');

jest.setTimeout(30000);

let u;
let plan;
let ana;
let bea;

async function entrar(usuario) {
  const agente = request.agent(app);
  const login = await agente
    .post('/api/auth/login')
    .send({ email: usuario.email, password: PASSWORD });
  expect(login.status).toBe(200);
  return agente;
}

beforeAll(async () => {
  u = await crearUsuarios(['autor', 'ana', 'bea']);
  plan = await crearExperiencia(u.autor);
  ana = await entrar(u.ana);
  bea = await entrar(u.bea);
});

afterAll(async () => {
  await borrarUsuarios(u);
  await prisma.$disconnect();
});

test('borrar mi valoración la quita de las listas, recalcula media y total y permite valorar de nuevo', async () => {
  const base = `/api/experiencias/${plan.id}`;
  await ana.put(`${base}/valoracion`).send({ puntuacion: 5, comentario: 'Genial' });
  await bea.put(`${base}/valoracion`).send({ puntuacion: 3 });
  expect((await ana.get(`${base}/resumen`)).body).toMatchObject({ total: 2, media: 4 });

  const res = await ana.delete(`${base}/valoracion`);

  expect(res.status).toBe(204);
  expect((await ana.get(`${base}/valoracion`)).body).toBeNull();
  const lista = (await ana.get(`${base}/valoraciones`)).body.valoraciones;
  expect(lista.map((v) => v.usuarioId)).toEqual([u.bea.id]);
  expect((await ana.get(`${base}/resumen`)).body).toMatchObject({ total: 1, media: 3 });

  const otraVez = await ana.delete(`${base}/valoracion`);
  expect(otraVez.status).toBe(404);

  const nueva = await ana.put(`${base}/valoracion`).send({ puntuacion: 2 });
  expect(nueva.status).toBe(201);
});
