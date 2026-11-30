// CS-77: borrar un plan propio por HTTP (DELETE /api/experiencias/:id).
// Se simulan los repositorios, sin necesitar MySQL; el borrado en cascada real se prueba en
// tests/mysql/borradoExperiencia.test.js.
jest.mock('../../src/repositories/usuarioRepository');
jest.mock('../../src/repositories/experienciaRepository');

const request = require('supertest');
const bcrypt = require('bcrypt');
const app = require('../../src/app');
const usuarioRepository = require('../../src/repositories/usuarioRepository');
const experienciaRepository = require('../../src/repositories/experienciaRepository');

let usuario;
let guardada;

beforeAll(async () => {
  usuario = {
    id: 1,
    nombreUsuario: 'ana',
    email: 'ana@ejemplo.com',
    passwordHash: await bcrypt.hash('secreta123', 4),
  };
});

beforeEach(() => {
  jest.resetAllMocks();
  usuarioRepository.buscarPorEmail.mockResolvedValue(usuario);
  usuarioRepository.buscarPorId.mockResolvedValue(usuario);
  guardada = { id: 10, titulo: 'Tarde cultural', autorId: 1, visibilidad: 'PUBLICA' };
  experienciaRepository.buscarPorId.mockImplementation(async (id) =>
    id === guardada?.id ? { ...guardada } : null,
  );
  experienciaRepository.borrar.mockImplementation(async (id) => {
    guardada = null;
    return { id };
  });
});

async function agenteConSesion() {
  const agente = request.agent(app);
  const login = await agente
    .post('/api/auth/login')
    .send({ email: usuario.email, password: 'secreta123' });
  expect(login.status).toBe(200);
  return agente;
}

test('el autor borra su plan: 204 y su enlace pasa a dar 404 «Contenido no disponible»', async () => {
  const agente = await agenteConSesion();

  const res = await agente.delete('/api/experiencias/10');
  expect(res.status).toBe(204);
  expect(experienciaRepository.borrar).toHaveBeenCalledWith(10);

  const despues = await agente.get('/api/experiencias/10');
  expect(despues.status).toBe(404);
  expect(despues.body.error).toBe('Contenido no disponible');
});

test('el plan público de otro usuario responde 403 y no se borra', async () => {
  guardada.autorId = 2;
  const agente = await agenteConSesion();

  const res = await agente.delete('/api/experiencias/10');

  expect(res.status).toBe(403);
  expect(res.body.error).toBe('No puedes borrar un plan de otro usuario');
  expect(experienciaRepository.borrar).not.toHaveBeenCalled();
});

test('el plan privado de otro usuario responde 404 sin revelar que existe', async () => {
  guardada.autorId = 2;
  guardada.visibilidad = 'PRIVADA';
  const agente = await agenteConSesion();

  const res = await agente.delete('/api/experiencias/10');

  expect(res.status).toBe(404);
  expect(res.body.error).toBe('Contenido no disponible');
  expect(experienciaRepository.borrar).not.toHaveBeenCalled();
});

test('un plan antiguo sin autor no se puede borrar', async () => {
  guardada.autorId = null;
  const agente = await agenteConSesion();

  const res = await agente.delete('/api/experiencias/10');

  expect(res.status).toBe(403);
  expect(experienciaRepository.borrar).not.toHaveBeenCalled();
});

test('un plan que no existe responde 404', async () => {
  const agente = await agenteConSesion();

  const res = await agente.delete('/api/experiencias/99');

  expect(res.status).toBe(404);
});

test('un identificador no válido responde 400', async () => {
  const agente = await agenteConSesion();

  const res = await agente.delete('/api/experiencias/abc');

  expect(res.status).toBe(400);
  expect(experienciaRepository.borrar).not.toHaveBeenCalled();
});

test('si otra petición lo borró entre la comprobación y el borrado (P2025), responde 404', async () => {
  experienciaRepository.borrar.mockRejectedValue(Object.assign(new Error('x'), { code: 'P2025' }));
  const agente = await agenteConSesion();

  const res = await agente.delete('/api/experiencias/10');

  expect(res.status).toBe(404);
  expect(res.body.error).toBe('Contenido no disponible');
});

test('sin sesión responde 401 y no consulta nada', async () => {
  const res = await request(app).delete('/api/experiencias/10');

  expect(res.status).toBe(401);
  expect(experienciaRepository.borrar).not.toHaveBeenCalled();
});
