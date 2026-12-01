// CS-77: borrar mi valoración por HTTP (DELETE /api/experiencias/:id/valoracion).
// Se simulan los repositorios, sin necesitar MySQL; el recálculo de la media y el total se prueba
// en tests/mysql/borradoValoracion.test.js.
jest.mock('../../src/repositories/usuarioRepository');
jest.mock('../../src/repositories/experienciaRepository');
jest.mock('../../src/repositories/valoracionRepository', () => ({
  borrar: jest.fn(),
  obtenerPorUsuarioYExperiencia: jest.fn(),
}));

const request = require('supertest');
const bcrypt = require('bcrypt');
const app = require('../../src/app');
const usuarioRepository = require('../../src/repositories/usuarioRepository');
const experienciaRepository = require('../../src/repositories/experienciaRepository');
const valoracionRepository = require('../../src/repositories/valoracionRepository');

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
  experienciaRepository.buscarPorId.mockImplementation(async (id) =>
    id === 10
      ? { id: 10, autorId: 2, visibilidad: 'PUBLICA' }
      : id === 11
        ? { id: 11, autorId: 2, visibilidad: 'PRIVADA' }
        : null,
  );
  valoracionRepository.borrar.mockResolvedValue({ id: 5 });
});

async function agenteConSesion() {
  const agente = request.agent(app);
  const login = await agente
    .post('/api/auth/login')
    .send({ email: usuario.email, password: 'secreta123' });
  expect(login.status).toBe(200);
  return agente;
}

test('borra mi valoración: 204 y se pide borrar la de mi usuario en ese plan', async () => {
  const agente = await agenteConSesion();

  const res = await agente.delete('/api/experiencias/10/valoracion');

  expect(res.status).toBe(204);
  expect(valoracionRepository.borrar).toHaveBeenCalledWith(1, 10);
});

test('si no he valorado el plan responde 404', async () => {
  valoracionRepository.borrar.mockResolvedValue(null);
  const agente = await agenteConSesion();

  const res = await agente.delete('/api/experiencias/10/valoracion');

  expect(res.status).toBe(404);
  expect(res.body.error).toBe('No has valorado este plan');
});

test('un plan que no puedo ver responde 404 «Contenido no disponible» sin tocar nada', async () => {
  const agente = await agenteConSesion();

  for (const id of [11, 99]) {
    const res = await agente.delete(`/api/experiencias/${id}/valoracion`);
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Contenido no disponible');
  }
  expect(valoracionRepository.borrar).not.toHaveBeenCalled();
});

test('un identificador no válido responde 400', async () => {
  const agente = await agenteConSesion();

  const res = await agente.delete('/api/experiencias/abc/valoracion');

  expect(res.status).toBe(400);
  expect(valoracionRepository.borrar).not.toHaveBeenCalled();
});

test('sin sesión responde 401', async () => {
  const res = await request(app).delete('/api/experiencias/10/valoracion');

  expect(res.status).toBe(401);
  expect(valoracionRepository.borrar).not.toHaveBeenCalled();
});
