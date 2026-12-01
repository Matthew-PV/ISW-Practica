// CS-77: borrar un plan con MySQL real. Comprueba qué se borra en cascada: las valoraciones, los
// lugares y los momentos del plan; no las de otros planes ni los usuarios. Se ejecuta con
// `npm run test:mysql`; crea y borra sus datos.
const request = require('supertest');
const app = require('../../src/app');
const {
  prisma,
  PASSWORD,
  crearUsuarios,
  crearExperiencia,
  borrarUsuarios,
} = require('../helpers/datosMysql');

jest.setTimeout(30000);

let u;
let plan;
let otroPlan;
let agente;

beforeAll(async () => {
  u = await crearUsuarios(['autora', 'lectora']);
  plan = await crearExperiencia(u.autora);
  otroPlan = await crearExperiencia(u.autora);
  await prisma.valoracion.create({
    data: { usuarioId: u.lectora.id, experienciaId: plan.id, puntuacion: 4 },
  });
  await prisma.valoracion.create({
    data: { usuarioId: u.lectora.id, experienciaId: otroPlan.id, puntuacion: 5 },
  });
  await prisma.momentoExperiencia.create({
    data: { experienciaId: plan.id, momento: 'Por la tarde' },
  });
  await prisma.lugarExperiencia.create({
    data: {
      experienciaId: plan.id,
      proveedorId: `p-${plan.id}`,
      nombre: 'Lugar',
      tipo: 'Calle',
      direccion: 'Calle',
      lat: 40,
      lon: -3,
      orden: 0,
    },
  });
  agente = request.agent(app);
  const login = await agente
    .post('/api/auth/login')
    .send({ email: u.autora.email, password: PASSWORD });
  expect(login.status).toBe(200);
});

afterAll(async () => {
  await borrarUsuarios(u);
  await prisma.$disconnect();
});

test('borrar el plan elimina sus valoraciones, lugares y momentos, y deja intacto el resto', async () => {
  const res = await agente.delete(`/api/experiencias/${plan.id}`);

  expect(res.status).toBe(204);
  expect(await prisma.experiencia.findUnique({ where: { id: plan.id } })).toBeNull();
  expect(await prisma.valoracion.count({ where: { experienciaId: plan.id } })).toBe(0);
  expect(await prisma.lugarExperiencia.count({ where: { experienciaId: plan.id } })).toBe(0);
  expect(await prisma.momentoExperiencia.count({ where: { experienciaId: plan.id } })).toBe(0);
  // Lo que no es de ese plan sigue ahí
  expect(await prisma.valoracion.count({ where: { experienciaId: otroPlan.id } })).toBe(1);
  expect(await prisma.usuario.count({ where: { id: u.lectora.id } })).toBe(1);

  const enlace = await agente.get(`/api/experiencias/${plan.id}`);
  expect(enlace.status).toBe(404);
  expect(enlace.body.error).toBe('Contenido no disponible');
});

test('un plan borrado desaparece de la búsqueda y del listado del autor', async () => {
  const buscado = await agente.get(`/api/experiencias?autor=${u.autora.nombreUsuario}`);
  expect(buscado.body.experiencias.map((e) => e.id)).toEqual([otroPlan.id]);
});
