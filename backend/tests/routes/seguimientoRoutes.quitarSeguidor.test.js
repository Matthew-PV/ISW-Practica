// CS-77: quitar a una persona de mis seguidores por HTTP (DELETE /api/seguimientos/seguidores/:id).
// Se simulan los repositorios; el efecto en los contadores y listas se prueba con MySQL real en
// tests/mysql/repositories/seguimientoRepository.test.js.
jest.mock('../../src/repositories/usuarioRepository');
jest.mock('../../src/repositories/seguimientoRepository');

const request = require('supertest');
const bcrypt = require('bcrypt');
const app = require('../../src/app');
const usuarioRepository = require('../../src/repositories/usuarioRepository');
const seguimientoRepository = require('../../src/repositories/seguimientoRepository');

let usuario;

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
  // Beatriz (id 2) sigue a Ana (id 1)
  seguimientoRepository.sigueA.mockImplementation(
    async (seguidorId, seguidoId) => seguidorId === 2 && seguidoId === 1,
  );
  seguimientoRepository.dejarDeSeguir.mockResolvedValue({ id: 9 });
});

async function agenteConSesion() {
  const agente = request.agent(app);
  const login = await agente
    .post('/api/auth/login')
    .send({ email: usuario.email, password: 'secreta123' });
  expect(login.status).toBe(200);
  return agente;
}

test('Ana quita a Beatriz de sus seguidores: 204 y se borra el seguimiento de Beatriz hacia Ana', async () => {
  const agente = await agenteConSesion();

  const res = await agente.delete('/api/seguimientos/seguidores/2');

  expect(res.status).toBe(204);
  expect(seguimientoRepository.dejarDeSeguir).toHaveBeenCalledWith(2, 1);
});

test('quitar a quien no me sigue responde 404 y no borra nada', async () => {
  const agente = await agenteConSesion();

  const res = await agente.delete('/api/seguimientos/seguidores/3');

  expect(res.status).toBe(404);
  expect(res.body.error).toBe('Esta persona no te sigue');
  expect(seguimientoRepository.dejarDeSeguir).not.toHaveBeenCalled();
});

test('si otra petición ya lo había quitado, responde 404', async () => {
  seguimientoRepository.dejarDeSeguir.mockResolvedValue(null);
  const agente = await agenteConSesion();

  const res = await agente.delete('/api/seguimientos/seguidores/2');

  expect(res.status).toBe(404);
});

test('quitarme a mí mismo responde 400', async () => {
  const agente = await agenteConSesion();

  const res = await agente.delete('/api/seguimientos/seguidores/1');

  expect(res.status).toBe(400);
  expect(seguimientoRepository.dejarDeSeguir).not.toHaveBeenCalled();
});

test('un identificador no válido responde 400', async () => {
  const agente = await agenteConSesion();

  const res = await agente.delete('/api/seguimientos/seguidores/abc');

  expect(res.status).toBe(400);
});

test('sin sesión responde 401', async () => {
  const res = await request(app).delete('/api/seguimientos/seguidores/2');

  expect(res.status).toBe(401);
});
