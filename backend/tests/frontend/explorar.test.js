/**
 * @jest-environment jsdom
 */

// Explorar (/paginas/experiencias/explorar.html): planes reales con filtros de categoría, momento, ciudad y amigos.
const { leer, cargarScripts } = require('../helpers/pantalla');

const HTML = leer('/paginas/experiencias/explorar.html');
const SCRIPTS = [
  'js/shared/api.js',
  'js/shared/pantalla.js',
  'js/shared/pestanas.js',
  'js/shared/planes.js',
  'js/shared/momentos.js',
  'js/social/personas.js',
  'js/experiencias/explorar.js',
];

const respuesta = (status, cuerpo) =>
  Promise.resolve({ ok: status < 400, status, json: async () => cuerpo });
const $ = (selector) => document.querySelector(selector);
const terminar = () => new Promise((r) => setTimeout(r, 0));

const plan = (id, extra = {}) => ({
  id,
  titulo: `Plan ${id}`,
  descripcion: 'Descripción',
  tipo: 'Gastronomía',
  visibilidad: 'PUBLICA',
  ciudad: { id: 3, nombre: 'Sevilla', pais: 'España' },
  autor: { id: 2, nombreUsuario: 'lucia', foto: null },
  ...extra,
});

const OPCIONES = {
  categorias: ['Gastronomía', 'Cultura'],
  momentos: [
    { grupo: 'Franja del día', valores: ['Mañana', 'Noche'] },
    { grupo: 'Estación', valores: ['Verano'] },
  ],
};
const CIUDADES = [
  { id: 1, nombre: 'Madrid', pais: 'España' },
  { id: 3, nombre: 'Sevilla', pais: 'España' },
];

// Servidor simulado: cada petición a /experiencias se responde con `planes(parametros)`
function servidor(
  planes = () => ({ experiencias: [plan(1), plan(2)], siguiente: null }),
  perfil = { ciudad: 'Sevilla' },
) {
  return jest.fn((ruta) => {
    if (ruta === '/api/auth/yo') return respuesta(200, { id: 1, nombreUsuario: 'ana' });
    if (ruta === '/api/perfil') return respuesta(200, perfil);
    if (ruta === '/api/ciudades') return respuesta(200, CIUDADES);
    if (ruta === '/api/experiencias/opciones') return respuesta(200, OPCIONES);
    if (ruta.startsWith('/api/experiencias?'))
      return respuesta(200, planes(new URLSearchParams(ruta.split('?')[1])));
    return respuesta(404, { error: 'No encontrado' });
  });
}

const peticionesDePlanes = () =>
  window.fetch.mock.calls.map(([ruta]) => ruta).filter((r) => r.startsWith('/api/experiencias?'));

async function abrir(busqueda = '', fetchSimulado = servidor()) {
  window.history.pushState({}, '', `/paginas/experiencias/explorar.html${busqueda}`);
  document.documentElement.innerHTML = HTML;
  window.fetch = fetchSimulado;
  cargarScripts(SCRIPTS);
  for (let i = 0; i < 6; i += 1) await terminar();
}

const botonCategoria = (texto) =>
  [...document.querySelectorAll('#filtros button')].find((b) => b.textContent === texto);
// CS-10: el filtro de momentos es un menú de casillas; marcar una lanza su `change`
const casillaMomento = (valor) => $(`#filtro-momento input[value="${valor}"]`);
const elegirMomentos = (...valores) => valores.forEach((valor) => casillaMomento(valor).click());
const momentosMarcados = () =>
  [...document.querySelectorAll('#filtro-momento input:checked')].map((c) => c.value);
const botonModo = (modo) => $(`#filtro-momento [data-modo="${modo}"]`);

test('los filtros quedan en la URL y se recuperan al volver', async () => {
  await abrir();
  botonCategoria('Cultura').click();
  elegirMomentos('Verano');
  await terminar();
  const busqueda = window.location.search;
  expect(busqueda).toBe('?categoria=Cultura&momento=Verano');

  const servidorNuevo = servidor();
  await abrir(busqueda, servidorNuevo);

  expect(momentosMarcados()).toEqual(['Verano']);
  expect(botonCategoria('Cultura').getAttribute('aria-pressed')).toBe('true');
  expect(peticionesDePlanes()).toEqual([
    '/api/experiencias?categoria=Cultura&momento=Verano&limite=12',
  ]);
});

test('empieza con los planes reales, cada tarjeta enlaza a su detalle y «Todos» está marcado', async () => {
  await abrir();

  const tarjetas = [...document.querySelectorAll('#resultados .tarjeta-plan')];
  expect(tarjetas.map((t) => t.querySelector('a').getAttribute('href'))).toEqual([
    '/paginas/experiencias/experiencia.html?id=1',
    '/paginas/experiencias/experiencia.html?id=2',
  ]);
  expect($('#filtros [aria-pressed="true"]').textContent).toBe('Todos');
  expect($('#total-planes').textContent).toBe('2 planes');
  expect(peticionesDePlanes()).toEqual(['/api/experiencias?limite=12']);
});

test('los botones de categoría salen de las opciones del backend', async () => {
  await abrir();

  expect([...document.querySelectorAll('#filtros button')].map((b) => b.textContent)).toEqual([
    'Todos',
    'Gastronomía',
    'Cultura',
  ]);
});

test('elegir una categoría vuelve a pedir los planes con ese filtro', async () => {
  await abrir();

  botonCategoria('Cultura').click();
  await terminar();
  await terminar();

  expect(peticionesDePlanes().at(-1)).toBe('/api/experiencias?categoria=Cultura&limite=12');
  expect(botonCategoria('Cultura').getAttribute('aria-pressed')).toBe('true');
  expect(botonCategoria('Todos').getAttribute('aria-pressed')).toBe('false');
});

test('el momento, la ciudad y «solo amigos» se combinan en la misma petición', async () => {
  await abrir();

  elegirMomentos('Verano');
  $('#filtro-ciudad').value = '3';
  $('#filtro-ciudad').dispatchEvent(new Event('change'));
  $('#filtro-amigos').checked = true;
  $('#filtro-amigos').dispatchEvent(new Event('change'));
  await terminar();
  await terminar();

  expect(peticionesDePlanes().at(-1)).toBe(
    '/api/experiencias?ciudadId=3&momento=Verano&amigos=true&limite=12',
  );
});

// Escribe o elige un valor en un filtro y espera a que lleguen los planes
async function cambiar(selector, valor) {
  $(selector).value = valor;
  $(selector).dispatchEvent(new Event('change'));
  await terminar();
  await terminar();
}

test('presupuesto, duración y valoración mínima filtran, y al vaciarlos dejan de filtrar', async () => {
  await abrir();

  await cambiar('#filtro-tarifa', '20');
  await cambiar('#filtro-duracion', '120');
  await cambiar('#filtro-minimo', '4');

  expect(peticionesDePlanes().at(-1)).toBe(
    '/api/experiencias?minimo=4&tarifaMax=20&duracionMax=120&limite=12',
  );

  await cambiar('#filtro-tarifa', '');
  await cambiar('#filtro-duracion', '');
  await cambiar('#filtro-minimo', '');

  expect(peticionesDePlanes().at(-1)).toBe('/api/experiencias?limite=12');
});

test('un presupuesto de 0 euros se envía: busca planes gratuitos', async () => {
  await abrir();

  await cambiar('#filtro-tarifa', '0');

  expect(peticionesDePlanes().at(-1)).toBe('/api/experiencias?tarifaMax=0&limite=12');
});

test('«Cargar más» pide la página siguiente con el cursor y el contador avisa de que hay más', async () => {
  const fetchSimulado = servidor((params) =>
    params.get('despuesDe')
      ? { experiencias: [plan(3)], siguiente: null }
      : { experiencias: [plan(5), plan(4)], siguiente: 4 },
  );
  await abrir('', fetchSimulado);
  expect($('#total-planes').textContent).toBe('2 planes o más');
  expect($('#mas-planes').classList.contains('d-none')).toBe(false);

  $('#mas-planes').click();
  await terminar();
  await terminar();

  expect(peticionesDePlanes().at(-1)).toBe('/api/experiencias?despuesDe=4&limite=12');
  expect(document.querySelectorAll('#resultados .tarjeta-plan')).toHaveLength(3);
  expect($('#total-planes').textContent).toBe('3 planes');
  expect($('#mas-planes').classList.contains('d-none')).toBe(true);
});

test('sin planes para los filtros muestra el aviso de vacío', async () => {
  await abrir(
    '',
    servidor(() => ({ experiencias: [], siguiente: null })),
  );

  expect($('#sin-resultados').classList.contains('d-none')).toBe(false);
  expect($('#total-planes').textContent).toBe('0 planes');
});

test('si falla la petición muestra el error con «Reintentar»', async () => {
  await abrir(
    '',
    jest.fn((ruta) => {
      if (ruta === '/api/auth/yo') return respuesta(200, { id: 1 });
      if (ruta.startsWith('/api/experiencias?'))
        return respuesta(500, { error: 'No se pudo cargar' });
      return respuesta(200, ruta === '/api/experiencias/opciones' ? OPCIONES : []);
    }),
  );

  expect($('#error-planes').textContent).toContain('No se pudo cargar');
  expect($('#error-planes').classList.contains('d-none')).toBe(false);
});

test('?tira=ciudad titula la página y filtra por la ciudad del perfil', async () => {
  await abrir('?tira=ciudad');

  expect($('#titulo-explorar').textContent).toBe('Planes en mi ciudad');
  expect($('#filtro-ciudad').value).toBe('3');
  expect(peticionesDePlanes()).toEqual(['/api/experiencias?ciudadId=3&limite=12']);
});

test('con una ciudad en la URL muestra sus planes y el título dice «Planes en» esa ciudad', async () => {
  await abrir('?ciudad=3');

  expect(peticionesDePlanes()).toEqual(['/api/experiencias?ciudadId=3&limite=12']);
  expect($('#filtro-ciudad').value).toBe('3');
  expect($('#titulo-explorar').textContent).toBe('Planes en Sevilla');
});

test('el título sigue a la ciudad elegida y vuelve a «Explorar» al quitarla', async () => {
  await abrir('?ciudad=3');

  await cambiar('#filtro-ciudad', '1');
  expect($('#titulo-explorar').textContent).toBe('Planes en Madrid');

  await cambiar('#filtro-ciudad', '');
  expect($('#titulo-explorar').textContent).toBe('Explorar');
});

const avisoVacio = () => $('#sin-resultados p').textContent;
const hayAvisoVacio = () => !$('#sin-resultados').classList.contains('d-none');

test('una ciudad sin planes lo dice con su nombre, y con más filtros vuelve a hablar de los filtros', async () => {
  await abrir(
    '?ciudad=3',
    servidor(() => ({ experiencias: [], siguiente: null })),
  );

  expect(hayAvisoVacio()).toBe(true);
  expect(avisoVacio()).toBe('Todavía no hay planes en Sevilla.');
  expect($('#error-planes').classList.contains('d-none')).toBe(true);

  await cambiar('#filtro-tarifa', '5');
  expect(avisoVacio()).toBe('No hay planes con estos filtros.');
});

test('una ciudad que no existe se explica sin enseñar planes de otras', async () => {
  await abrir('?ciudad=999');

  expect(document.querySelectorAll('#resultados .tarjeta-plan')).toHaveLength(0);
  expect(hayAvisoVacio()).toBe(true);
  expect(avisoVacio()).toBe('Esa ciudad no está en el catálogo de PlanB.');
  expect($('#total-planes').textContent).toBe('0 planes');
  expect($('#error-planes').classList.contains('d-none')).toBe(true);
  // El desplegable marca «Todas» (no se queda en blanco), así que hace falta otra salida
  expect($('#filtro-ciudad').selectedOptions[0]?.textContent).toBe('Todas');
  expect($('#limpiar-filtros').classList.contains('d-none')).toBe(false);

  await cambiar('#filtro-ciudad', '1');
  expect(document.querySelectorAll('#resultados .tarjeta-plan')).toHaveLength(2);
  expect(hayAvisoVacio()).toBe(false);
});

test('?tira=amigos marca «solo amigos» desde el principio', async () => {
  await abrir('?tira=amigos');

  expect($('#filtro-amigos').checked).toBe(true);
  expect(peticionesDePlanes()).toEqual(['/api/experiencias?amigos=true&limite=12']);
});

test('?q= viene de la búsqueda y se envía como filtro', async () => {
  await abrir('?q=tapas');

  expect(peticionesDePlanes()).toEqual(['/api/experiencias?texto=tapas&limite=12']);
});

test('sin sesión vuelve al inicio de sesión', async () => {
  const locationReal = window.location;
  Object.defineProperty(window, 'location', {
    value: { search: '', href: '' },
    configurable: true,
    writable: true,
  });
  await abrir(
    '',
    jest.fn(() => respuesta(401, { error: 'No autenticado' })),
  );

  expect(window.location.href).toBe('/paginas/acceso/iniciar-sesion.html');
  Object.defineProperty(window, 'location', {
    value: locationReal,
    configurable: true,
    writable: true,
  });
});

test('«Limpiar filtros» solo aparece con algún filtro puesto y los quita todos', async () => {
  await abrir('?categoria=Cultura&momento=Verano');
  expect($('#limpiar-filtros').classList.contains('d-none')).toBe(false);

  $('#limpiar-filtros').click();
  await terminar();

  expect(window.location.search).toBe('');
  expect(momentosMarcados()).toEqual([]);
  expect(peticionesDePlanes().at(-1)).toBe('/api/experiencias?limite=12');
  expect($('#limpiar-filtros').classList.contains('d-none')).toBe(true);
});

test('en «mi ciudad», si la ciudad del perfil no está en el catálogo se avisa', async () => {
  await abrir('?tira=ciudad', servidor(undefined, { ciudad: 'Villanueva' }));

  expect($('#subtitulo-explorar').textContent).toBe(
    'Tu ciudad no está en el catálogo: se muestran todas.',
  );
});

describe('CS-10: varios momentos con «Alguno» o «Todos»', () => {
  test('sin nada marcado el menú dice «Cualquiera» y no se filtra por momento', async () => {
    await abrir();

    expect($('#filtro-momento-boton').textContent).toBe('Cualquiera');
    expect($('#filtro-momento-boton').getAttribute('aria-labelledby')).toBe(
      'etiqueta-momento filtro-momento-boton',
    );
    expect(botonModo('alguno').getAttribute('aria-pressed')).toBe('true');
    expect(peticionesDePlanes()).toEqual(['/api/experiencias?limite=12']);
  });

  test('varios momentos van repetidos en la petición y en la URL; «Alguno» es el modo por defecto', async () => {
    await abrir();

    elegirMomentos('Noche', 'Verano');
    await terminar();

    expect($('#filtro-momento-boton').textContent).toBe('Noche, Verano');
    expect(peticionesDePlanes().at(-1)).toBe(
      '/api/experiencias?momento=Noche&momento=Verano&limite=12',
    );
    expect(window.location.search).toBe('?momento=Noche&momento=Verano');
  });

  test('«Todos» añade modoMomento=todos y se recupera al volver', async () => {
    await abrir();
    elegirMomentos('Noche', 'Verano');
    botonModo('todos').click();
    await terminar();

    expect(peticionesDePlanes().at(-1)).toBe(
      '/api/experiencias?momento=Noche&momento=Verano&modoMomento=todos&limite=12',
    );
    const busqueda = window.location.search;
    expect(busqueda).toBe('?momento=Noche&momento=Verano&modoMomento=todos');

    await abrir(busqueda, servidor());

    expect(momentosMarcados()).toEqual(['Noche', 'Verano']);
    expect(botonModo('todos').getAttribute('aria-pressed')).toBe('true');
    expect(peticionesDePlanes()).toEqual([
      '/api/experiencias?momento=Noche&momento=Verano&modoMomento=todos&limite=12',
    ]);
  });

  test('«Quitar selección» desmarca todo y vuelve a pedir sin momentos', async () => {
    await abrir('?momento=Noche&momento=Verano');

    $('#filtro-momento .menu-momentos-quitar').click();
    await terminar();

    expect(momentosMarcados()).toEqual([]);
    expect($('#filtro-momento-boton').textContent).toBe('Cualquiera');
    expect(peticionesDePlanes().at(-1)).toBe('/api/experiencias?limite=12');
    expect(window.location.search).toBe('');
  });

  test('«Limpiar filtros» también vuelve al modo «Alguno»', async () => {
    await abrir('?momento=Noche&modoMomento=todos');

    $('#limpiar-filtros').click();
    await terminar();

    expect(momentosMarcados()).toEqual([]);
    expect(botonModo('alguno').getAttribute('aria-pressed')).toBe('true');
  });

  test('el buscador va en la fila de las pestañas, no en la cabecera', async () => {
    await abrir();

    expect($('header.cabecera form[role="search"]')).toBeNull();
    expect($('.barra-explorar #buscador-explorar input[name="q"]')).not.toBeNull();
    expect(document.body.textContent).not.toContain('buscador de arriba');
  });
});
