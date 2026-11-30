// CS-10: reglas del servicio que busca experiencias con filtros. El repositorio se simula; la
// consulta real (visibilidad, filtros y cursor) se prueba con MySQL (tests/mysql/busquedaExperiencias).
jest.mock('../../src/repositories/experienciaRepository');

const experienciaRepository = require('../../src/repositories/experienciaRepository');
const { buscar } = require('../../src/services/experienciaService');
const { FOTO_POR_DEFECTO } = require('../../src/services/shared/fotoPorDefecto');

const SIN_FILTROS = {
  texto: null,
  ciudadId: null,
  categoria: null,
  momentos: [],
  modoMomento: 'alguno',
  soloAmigos: false,
  minimo: null,
  tarifaMax: null,
  duracionMax: null,
};

beforeEach(() => {
  jest.resetAllMocks();
  experienciaRepository.buscar.mockResolvedValue([]);
});

test('sin filtros pide la primera página con una fila de más', async () => {
  await buscar(1, {});

  expect(experienciaRepository.buscar).toHaveBeenCalledWith(1, SIN_FILTROS, null, 11);
});

test('pasa al repositorio los filtros ya leídos y el cursor', async () => {
  await buscar(1, {
    texto: '  tapas ',
    ciudadId: '3',
    categoria: 'Gastronomía',
    momento: 'Atardecer',
    amigos: 'true',
    minimo: '4',
    tarifaMax: '20',
    duracionMax: '120',
    despuesDe: '30',
    limite: '5',
  });

  expect(experienciaRepository.buscar).toHaveBeenCalledWith(
    1,
    {
      texto: 'tapas',
      ciudadId: 3,
      categoria: 'Gastronomía',
      momentos: ['Atardecer'],
      modoMomento: 'alguno',
      soloAmigos: true,
      minimo: 4,
      tarifaMax: '20',
      duracionMax: 120,
    },
    30,
    6,
  );
});

test('los filtros vacíos (un formulario sin rellenar) no filtran', async () => {
  await buscar(1, {
    texto: '  ',
    ciudadId: '',
    categoria: '',
    momento: '',
    modoMomento: '',
    amigos: 'false',
    minimo: '',
    tarifaMax: '',
    duracionMax: '',
  });

  expect(experienciaRepository.buscar).toHaveBeenCalledWith(1, SIN_FILTROS, null, 11);
});

test('CS-56: varios momentos repetidos en la URL y el modo «todos» llegan como lista', async () => {
  await buscar(1, { momento: ['Atardecer', 'Verano'], modoMomento: 'todos' });

  expect(experienciaRepository.buscar).toHaveBeenCalledWith(
    1,
    { ...SIN_FILTROS, momentos: ['Atardecer', 'Verano'], modoMomento: 'todos' },
    null,
    11,
  );
});

test('CS-56: un momento repetido en la URL cuenta una sola vez', async () => {
  await buscar(1, { momento: ['Noche', 'Noche'] });

  expect(experienciaRepository.buscar).toHaveBeenCalledWith(
    1,
    { ...SIN_FILTROS, momentos: ['Noche'] },
    null,
    11,
  );
});

test('un presupuesto de 0 euros filtra: busca solo planes gratuitos', async () => {
  await buscar(1, { tarifaMax: '0' });

  expect(experienciaRepository.buscar).toHaveBeenCalledWith(
    1,
    { ...SIN_FILTROS, tarifaMax: '0' },
    null,
    11,
  );
});

test('devuelve la página, el cursor de la siguiente y la foto por defecto del autor', async () => {
  experienciaRepository.buscar.mockResolvedValue([
    { id: 9, autor: { id: 2, nombreUsuario: 'bea', foto: null } },
    { id: 8, autor: null },
    { id: 7, autor: null },
  ]);

  await expect(buscar(1, { limite: '2' })).resolves.toEqual({
    experiencias: [
      { id: 9, autor: { id: 2, nombreUsuario: 'bea', foto: FOTO_POR_DEFECTO } },
      { id: 8, autor: null },
    ],
    siguiente: 8,
  });
});

test.each([
  ['una categoría fuera de la lista', { categoria: 'Compras' }],
  ['un momento fuera de la lista', { momento: 'En invierno' }],
  ['un momento fuera de la lista junto a uno válido', { momento: ['Noche', 'En invierno'] }],
  ['un modo de momentos desconocido', { modoMomento: 'cualquiera' }],
  ['una ciudad que no es un id', { ciudadId: 'madrid' }],
  ['una valoración mínima fuera de 1 a 5', { minimo: '6' }],
  ['una valoración mínima con decimales', { minimo: '3.5' }],
  ['un presupuesto negativo', { tarifaMax: '-5' }],
  ['un presupuesto que no es un importe', { tarifaMax: 'barato' }],
  ['una duración máxima de 0 minutos', { duracionMax: '0' }],
  ['una duración máxima con decimales', { duracionMax: '90.5' }],
  ['un filtro de amigos que no es true ni false', { amigos: 'si' }],
  ['un texto de más de 191 caracteres', { texto: 'a'.repeat(192) }],
  ['un texto repetido en la URL', { texto: ['a', 'b'] }],
  ['una paginación no válida', { limite: '51' }],
])('%s responde 400 sin consultar la base de datos', async (_caso, filtros) => {
  await expect(buscar(1, filtros)).rejects.toMatchObject({ status: 400 });
  expect(experienciaRepository.buscar).not.toHaveBeenCalled();
});
