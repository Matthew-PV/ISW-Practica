// CS-61, objetivo 6: reglas para enviar solicitudes de amistad.
jest.mock('../../src/repositories/usuarioRepository', () => ({ buscarPorId: jest.fn() }));
jest.mock('../../src/repositories/amistadRepository', () => ({
  buscarEntreUsuarios: jest.fn(),
  buscarPorId: jest.fn(),
  crear: jest.fn(),
  aceptar: jest.fn(),
  borrar: jest.fn(),
  listarSolicitudesRecibidas: jest.fn(),
}));

const usuarioRepository = require('../../src/repositories/usuarioRepository');
const amistadRepository = require('../../src/repositories/amistadRepository');
const {
  enviarSolicitud,
  responderSolicitud,
  eliminarAmistad,
  sonAmigos,
  listarSolicitudesRecibidas,
} = require('../../src/services/amistadService');

beforeEach(() => {
  jest.resetAllMocks();
  usuarioRepository.buscarPorId.mockImplementation(async (id) =>
    id === 1 || id === 2 || id === 3 ? { id } : null,
  );
  amistadRepository.buscarEntreUsuarios.mockResolvedValue(null);
});

test('crea una solicitud si ambos usuarios existen y no tienen relación previa', async () => {
  amistadRepository.crear.mockResolvedValue({
    id: 10,
    solicitanteId: 1,
    destinatarioId: 2,
    estado: 'PENDIENTE',
  });

  await expect(enviarSolicitud(1, 2)).resolves.toMatchObject({ id: 10, estado: 'PENDIENTE' });
  expect(amistadRepository.crear).toHaveBeenCalledWith(1, 2);
});

test('rechaza una solicitud a un usuario inexistente', async () => {
  await expect(enviarSolicitud(1, 99)).rejects.toMatchObject({ status: 404 });
  expect(amistadRepository.crear).not.toHaveBeenCalled();
});

test('rechaza enviarse una solicitud a sí mismo', async () => {
  await expect(enviarSolicitud(1, 1)).rejects.toMatchObject({ status: 400 });
  expect(amistadRepository.crear).not.toHaveBeenCalled();
});

test.each(['PENDIENTE', 'ACEPTADA'])(
  'rechaza una relación previa en estado %s, incluso en el otro sentido',
  async (estado) => {
    amistadRepository.buscarEntreUsuarios.mockResolvedValue({
      solicitanteId: 2,
      destinatarioId: 1,
      estado,
    });

    await expect(enviarSolicitud(1, 2)).rejects.toMatchObject({ status: 400 });
    expect(amistadRepository.crear).not.toHaveBeenCalled();
  },
);

const SOLICITUD = { id: 10, solicitanteId: 1, destinatarioId: 2, estado: 'PENDIENTE' };
const AMISTAD = { ...SOLICITUD, estado: 'ACEPTADA' };

test('el destinatario puede aceptar una solicitud pendiente', async () => {
  amistadRepository.buscarPorId.mockResolvedValue(SOLICITUD);
  amistadRepository.aceptar.mockResolvedValue(AMISTAD);

  await expect(responderSolicitud(2, 10, true)).resolves.toEqual(AMISTAD);
  expect(amistadRepository.aceptar).toHaveBeenCalledWith(10);
});

test('el destinatario puede rechazar una solicitud pendiente', async () => {
  amistadRepository.buscarPorId.mockResolvedValue(SOLICITUD);
  amistadRepository.borrar.mockResolvedValue(SOLICITUD);

  await expect(responderSolicitud(2, 10, false)).resolves.toEqual(SOLICITUD);
  // Solo borra si sigue pendiente: si la aceptaron entre medias, no destruye la amistad
  expect(amistadRepository.borrar).toHaveBeenCalledWith(10, 'PENDIENTE');
});

test('quien no es el destinatario recibe 404, como si la solicitud no existiera', async () => {
  amistadRepository.buscarPorId.mockResolvedValue(SOLICITUD);

  await expect(responderSolicitud(1, 10, true)).rejects.toMatchObject({ status: 404 });
  expect(amistadRepository.aceptar).not.toHaveBeenCalled();
  expect(amistadRepository.borrar).not.toHaveBeenCalled();
});

test('un tercero no averigua el estado de una amistad ajena: 404 aunque ya esté aceptada', async () => {
  amistadRepository.buscarPorId.mockResolvedValue(AMISTAD);

  await expect(responderSolicitud(3, 10, true)).rejects.toMatchObject({ status: 404 });
});

test('no permite responder una relación que ya no está pendiente', async () => {
  amistadRepository.buscarPorId.mockResolvedValue(AMISTAD);

  await expect(responderSolicitud(2, 10, true)).rejects.toMatchObject({ status: 400 });
  expect(amistadRepository.aceptar).not.toHaveBeenCalled();
});

test.each([1, 2])(
  'cualquiera de los participantes puede eliminar una amistad',
  async (usuarioId) => {
    amistadRepository.buscarPorId.mockResolvedValue(AMISTAD);
    amistadRepository.borrar.mockResolvedValue(AMISTAD);

    await expect(eliminarAmistad(usuarioId, 10)).resolves.toEqual(AMISTAD);
    expect(amistadRepository.borrar).toHaveBeenCalledWith(10, AMISTAD.estado);
  },
);

test('un tercero recibe 404, como si la amistad no existiera', async () => {
  amistadRepository.buscarPorId.mockResolvedValue(AMISTAD);

  await expect(eliminarAmistad(3, 10)).rejects.toMatchObject({
    status: 404,
    message: 'La amistad no existe',
  });
  expect(amistadRepository.borrar).not.toHaveBeenCalled();
});

// A5: el solicitante cancela su solicitud pendiente; el destinatario la rechaza con responderSolicitud
test('el solicitante puede cancelar su solicitud pendiente', async () => {
  amistadRepository.buscarPorId.mockResolvedValue({
    id: 10,
    solicitanteId: 1,
    destinatarioId: 2,
    estado: 'PENDIENTE',
  });
  amistadRepository.borrar.mockResolvedValue({ id: 10 });

  await expect(eliminarAmistad(1, 10)).resolves.toEqual({ id: 10 });
  expect(amistadRepository.borrar).toHaveBeenCalledWith(10, 'PENDIENTE');
});

test('el destinatario no puede cancelar una solicitud pendiente (403); un tercero recibe 404', async () => {
  amistadRepository.buscarPorId.mockResolvedValue({
    id: 10,
    solicitanteId: 1,
    destinatarioId: 2,
    estado: 'PENDIENTE',
  });

  await expect(eliminarAmistad(2, 10)).rejects.toMatchObject({ status: 403 });
  await expect(eliminarAmistad(3, 10)).rejects.toMatchObject({ status: 404 });
  expect(amistadRepository.borrar).not.toHaveBeenCalled();
});

test.each([
  ['una amistad aceptada', { ...AMISTAD }, true],
  ['una solicitud pendiente', { ...SOLICITUD }, false],
  ['ninguna relación', null, false],
])('sonAmigos devuelve %s solo cuando la relación está aceptada', async (_, relacion, esperado) => {
  amistadRepository.buscarEntreUsuarios.mockResolvedValue(relacion);

  await expect(sonAmigos(1, 2)).resolves.toBe(esperado);
  expect(amistadRepository.buscarEntreUsuarios).toHaveBeenCalledWith(1, 2);
});

test('lista las solicitudes recibidas por el usuario de la sesión', async () => {
  amistadRepository.listarSolicitudesRecibidas.mockResolvedValue([]);

  await expect(listarSolicitudesRecibidas(2)).resolves.toEqual([]);
  expect(amistadRepository.listarSolicitudesRecibidas).toHaveBeenCalledWith(2);
});

// Peticiones simultáneas: el repositorio devuelve null cuando MySQL detecta que otra petición
// se adelantó (pareja ya creada o fila ya borrada). El servicio responde con un error claro.
test('si otra petición crea antes la misma pareja, responde 400', async () => {
  amistadRepository.crear.mockResolvedValue(null);

  await expect(enviarSolicitud(1, 2)).rejects.toMatchObject({
    status: 400,
    message: 'Ya existe una solicitud o amistad entre estos usuarios',
  });
});

test.each([
  ['aceptar', true, 'aceptar'],
  ['rechazar', false, 'borrar'],
])(
  'si la solicitud desaparece mientras se intenta %s, responde 404',
  async (_accion, aceptar, metodo) => {
    amistadRepository.buscarPorId.mockResolvedValue({
      id: 10,
      solicitanteId: 1,
      destinatarioId: 2,
      estado: 'PENDIENTE',
    });
    amistadRepository[metodo].mockResolvedValue(null);

    await expect(responderSolicitud(2, 10, aceptar)).rejects.toMatchObject({
      status: 404,
      message: 'La solicitud de amistad no existe',
    });
  },
);

test('si la amistad desaparece mientras se elimina, responde 404', async () => {
  amistadRepository.buscarPorId.mockResolvedValue({
    id: 10,
    solicitanteId: 1,
    destinatarioId: 2,
    estado: 'ACEPTADA',
  });
  amistadRepository.borrar.mockResolvedValue(null);

  await expect(eliminarAmistad(1, 10)).rejects.toMatchObject({
    status: 404,
    message: 'La amistad no existe',
  });
});
