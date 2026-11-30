/**
 * @jest-environment jsdom
 */
// CS-66: la cabecera común de las pantallas con sesión (HTML idéntico en todas) y su
// comportamiento (js/shared/cabecera.js): cerrar sesión, menú de cuenta y buscador.
// Sustituye a navegacion.test.js, que comprobaba la barra anterior.
const { leer, cargarScripts } = require('../helpers/pantalla');

const PAGINAS = [
  'bienvenida',
  'explorar',
  'mis-planes',
  'amigos',
  'perfil',
  'ajustes',
  'usuario',
  'experiencia',
];
// Enlace de la cabecera que lleva aria-current="page" en cada página (ninguno en el resto)
const ACTUAL = {
  bienvenida: 'Inicio',
  explorar: 'Explorar',
  'mis-planes': 'Mis planes',
  amigos: 'Amigos',
  perfil: 'Mi perfil',
  ajustes: 'Ajustes',
  usuario: null,
  experiencia: null,
};

const $ = (selector) => document.querySelector(selector);
const terminar = () => new Promise((r) => setTimeout(r, 0));
const cargar = (pagina) => {
  document.documentElement.innerHTML = leer(`${pagina}.html`);
};

describe.each(PAGINAS)('cabecera de %s.html', (pagina) => {
  beforeEach(() => cargar(pagina));

  test('tiene la navegación principal con la marca, «Inicio», «Explorar», «Mis planes» y «Amigos»', () => {
    const enlaces = [
      ...document.querySelectorAll('header.cabecera nav[aria-label="Principal"] a'),
    ].map((a) => [
      a.textContent.trim() || a.querySelector('img')?.getAttribute('alt'),
      a.getAttribute('href'),
    ]);

    expect(enlaces).toEqual([
      ['PlanB', '/paginas/cuenta/bienvenida.html'],
      ['Inicio', '/paginas/cuenta/bienvenida.html'],
      ['Explorar', '/paginas/experiencias/explorar.html'],
      ['Mis planes', '/paginas/cuenta/mis-planes.html'],
      ['Amigos', '/paginas/social/amigos.html'],
    ]);
  });

  // CS-10: Explorar no lo lleva en la cabecera, sino en la fila de sus pestañas
  test('tiene el buscador de planes y personas', () => {
    if (pagina === 'explorar') expect($('header.cabecera form[role="search"]')).toBeNull();
    const zona = pagina === 'explorar' ? 'main .barra-explorar' : 'header.cabecera';
    const formulario = $(
      `${zona} form[role="search"][action="/paginas/experiencias/explorar.html"][method="get"]`,
    );
    expect(formulario).not.toBeNull();

    const campo = formulario.querySelector('input[type="search"][name="q"]');
    expect(campo).not.toBeNull();
    expect(campo.getAttribute('aria-label')).toBe('Buscar planes y personas');

    const boton = formulario.querySelector('button[type="submit"]');
    expect(boton).not.toBeNull();
    expect(boton.textContent.trim()).toBe('Buscar');
  });

  test('tiene el menú de cuenta con «Mi perfil», «Ajustes» y «Cerrar sesión»', () => {
    const menu = $('header.cabecera details.menu-cuenta');
    expect(menu).not.toBeNull();
    expect(menu.querySelector('summary').textContent).toContain('Cuenta');

    const perfil = menu.querySelector('a[href="/paginas/cuenta/perfil.html"]');
    expect(perfil.textContent.trim()).toBe('Mi perfil');

    const ajustes = menu.querySelector('a[href="/paginas/cuenta/ajustes.html"]');
    expect(ajustes.textContent.trim()).toBe('Ajustes');

    const cerrar = menu.querySelector('button#cerrar-sesion[data-cerrar-sesion]');
    expect(cerrar).not.toBeNull();
    expect(cerrar.textContent.trim()).toBe('Cerrar sesión');
  });

  test('el menú de cuenta lleva el avatar como imagen decorativa de 32 px con la foto por defecto', () => {
    const avatar = $('details.menu-cuenta summary img.menu-avatar');
    expect(avatar).not.toBeNull();
    expect(avatar.getAttribute('src')).toBe('/img/foto-por-defecto.svg');
    expect(avatar.getAttribute('alt')).toBe('');
    expect(avatar.getAttribute('width')).toBe('32');
    expect(avatar.getAttribute('height')).toBe('32');
  });

  test('tiene el enlace «Saltar al contenido» y el contenido principal', () => {
    const saltar = [...document.querySelectorAll('a')].find(
      (a) => a.textContent.trim() === 'Saltar al contenido',
    );
    expect(saltar.getAttribute('href')).toBe('#contenido');
    expect(document.querySelector('main#contenido')).not.toBeNull();
  });

  test('marca la sección actual con aria-current="page" solo donde corresponde', () => {
    const marcados = [...document.querySelectorAll('header.cabecera [aria-current]')];

    expect(marcados.every((e) => e.getAttribute('aria-current') === 'page')).toBe(true);
    expect(marcados.map((e) => e.textContent.trim())).toEqual(
      ACTUAL[pagina] ? [ACTUAL[pagina]] : [],
    );
  });
});

test('la cabecera es idéntica en todas las pantallas con sesión (salvo aria-current y el buscador de Explorar)', () => {
  const cabeceras = PAGINAS.map((pagina) => {
    cargar(pagina);
    const cabecera = $('header.cabecera');
    expect(cabecera).not.toBeNull();
    // Explorar lleva el buscador en la fila de sus pestañas (CS-10)
    cabecera.querySelector('form[role="search"]')?.remove();
    return cabecera.outerHTML.replace(/\s+aria-current="[^"]*"/g, '').replace(/\s+/g, ' ');
  });

  for (const cabecera of cabeceras) {
    expect(cabecera).toBe(cabeceras[0]);
  }
});

describe('comportamiento de js/shared/cabecera.js', () => {
  const locationReal = window.location;
  const respuesta204 = () =>
    Promise.resolve({ ok: true, status: 204, json: () => Promise.reject(new Error('sin cuerpo')) });
  const cerrar = () => $('#cerrar-sesion');
  const menu = () => $('details.menu-cuenta');

  beforeEach(() => {
    cargar('bienvenida');
    window.fetch = jest.fn();
    // Un `location` simple, para ver a qué dirección intenta ir sin que jsdom navegue
    Object.defineProperty(window, 'location', {
      value: { search: '', href: 'http://localhost/paginas/cuenta/bienvenida.html' },
      configurable: true,
      writable: true,
    });
    cargarScripts(['js/shared/api.js', 'js/shared/pantalla.js', 'js/shared/cabecera.js']);
    window.fetch.mockClear(); // la petición del avatar al cargar no es lo que miden las pruebas de abajo
  });

  afterEach(() => {
    Object.defineProperty(window, 'location', {
      value: locationReal,
      configurable: true,
      writable: true,
    });
  });

  test('«Cerrar sesión» hace una sola llamada POST a /api/auth/logout', async () => {
    window.fetch.mockReturnValue(respuesta204());

    cerrar().click();
    await terminar();

    expect(window.fetch).toHaveBeenCalledTimes(1);
    const [ruta, opciones] = window.fetch.mock.calls[0];
    expect(ruta).toBe('/api/auth/logout');
    expect(opciones.method).toBe('POST');
  });

  test('cualquier botón con data-cerrar-sesion cierra la sesión', async () => {
    const otro = document.createElement('button');
    otro.dataset.cerrarSesion = '';
    otro.textContent = 'Cerrar sesión';
    document.body.append(otro);
    cargarScripts(['js/shared/api.js', 'js/shared/pantalla.js', 'js/shared/cabecera.js']);
    window.fetch.mockClear();
    window.fetch.mockReturnValue(respuesta204());

    otro.click();
    await terminar();

    expect(window.fetch).toHaveBeenCalledTimes(1);
    expect(window.fetch.mock.calls[0][0]).toBe('/api/auth/logout');
  });

  test('mientras espera, el botón dice «Cerrando sesión…» y está desactivado', async () => {
    window.fetch.mockReturnValue(new Promise(() => {})); // el servidor no contesta todavía

    cerrar().click();
    await terminar();

    expect(cerrar().textContent.trim()).toBe('Cerrando sesión…');
    expect(cerrar().disabled).toBe(true);
  });

  test('con éxito, se va a /paginas/acceso/iniciar-sesion.html', async () => {
    window.fetch.mockReturnValue(respuesta204());

    cerrar().click();
    await terminar();

    expect(window.location.href).toBe('/paginas/acceso/iniciar-sesion.html');
  });

  test('si falla, el botón se recupera y aparece un aviso', async () => {
    window.fetch.mockRejectedValue(new TypeError('Failed to fetch')); // servidor caído

    cerrar().click();
    await terminar();

    expect(cerrar().textContent.trim()).toBe('Cerrar sesión');
    expect(cerrar().disabled).toBe(false);
    const aviso = $('[role="alert"]');
    expect(aviso).not.toBeNull();
    expect(aviso.textContent).toContain('No se ha podido cerrar la sesión. Inténtalo de nuevo.');
    expect(window.location.href).toBe('http://localhost/paginas/cuenta/bienvenida.html');
  });

  test('pulsar fuera del menú de cuenta lo cierra', () => {
    menu().open = true;

    document.body.click();

    expect(menu().open).toBe(false);
  });

  test('Escape cierra el menú y devuelve el foco al resumen', () => {
    menu().open = true;

    menu()
      .querySelector('summary')
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    expect(menu().open).toBe(false);
    expect(document.activeElement).toBe(menu().querySelector('summary'));
  });

  test.each(['', '   '])('el buscador no se envía con el texto %j', (texto) => {
    const formulario = $('form[role="search"]');
    formulario.querySelector('input[name="q"]').value = texto;
    const envio = new Event('submit', { bubbles: true, cancelable: true });

    formulario.dispatchEvent(envio);

    expect(envio.defaultPrevented).toBe(true);
  });

  test('el buscador se envía con texto', () => {
    const formulario = $('form[role="search"]');
    formulario.querySelector('input[name="q"]').value = 'ana';
    const envio = new Event('submit', { bubbles: true, cancelable: true });

    formulario.dispatchEvent(envio);

    expect(envio.defaultPrevented).toBe(false);
  });
});

describe('avatar del menú de cuenta', () => {
  const avatar = () => $('summary img.menu-avatar');
  const cargarCon = async (respuesta) => {
    cargar('bienvenida');
    window.fetch = jest.fn().mockImplementation(respuesta);
    cargarScripts(['js/shared/api.js', 'js/shared/pantalla.js', 'js/shared/cabecera.js']);
    await terminar();
  };
  const json = (datos) => () =>
    Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(datos) });

  test('pide el perfil propio al cargar y muestra su foto', async () => {
    await cargarCon(json({ foto: 'https://cdn.example/ana.jpg' }));

    expect(window.fetch.mock.calls[0][0]).toBe('/api/perfil');
    expect(avatar().getAttribute('src')).toBe('https://cdn.example/ana.jpg');
  });

  test('sin foto en el perfil deja la foto por defecto', async () => {
    await cargarCon(json({ foto: null }));

    expect(avatar().getAttribute('src')).toBe('/img/foto-por-defecto.svg');
  });

  test('si falla la petición deja la foto por defecto y no rompe la cabecera', async () => {
    await cargarCon(() => Promise.reject(new TypeError('Failed to fetch')));

    expect(avatar().getAttribute('src')).toBe('/img/foto-por-defecto.svg');
  });
});

describe('campana de notificaciones', () => {
  const json = (datos) => () =>
    Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(datos) });
  const SOLICITUDES = [
    { id: 3, solicitante: { id: 5, nombreUsuario: 'luis', foto: '/img/foto-por-defecto.svg' } },
  ];
  const cargarCon = async (respuesta) => {
    cargar('bienvenida');
    window.fetch = jest
      .fn()
      .mockImplementation((ruta) =>
        ruta === '/api/amistades/solicitudes' ? respuesta() : json({})(),
      );
    cargarScripts(['js/shared/api.js', 'js/shared/pantalla.js', 'js/shared/cabecera.js']);
    await terminar();
  };

  test('muestra cada solicitud pendiente como notificación con el contador', async () => {
    await cargarCon(json(SOLICITUDES));

    expect($('#contador-notificaciones').textContent).toBe('1');
    expect($('#contador-notificaciones').classList.contains('d-none')).toBe(false);
    expect($('#lista-notificaciones a').getAttribute('href')).toBe(
      '/paginas/social/usuario.html?nombre=luis',
    );
    expect($('#lista-notificaciones').textContent).toContain('luis quiere ser tu amigo');
    expect($('#sin-notificaciones').classList.contains('d-none')).toBe(true);
  });

  // Respuesta a una solicitud desde la propia notificación (A2, A4)
  const cargarYResponder = async (respuestaPatch) => {
    cargar('bienvenida');
    window.fetch = jest.fn().mockImplementation((ruta, opciones) => {
      if (ruta === '/api/amistades/solicitudes') return json(SOLICITUDES)();
      if (opciones?.method === 'PATCH') return respuestaPatch();
      return json({})();
    });
    cargarScripts(['js/shared/api.js', 'js/shared/pantalla.js', 'js/shared/cabecera.js']);
    await terminar();
  };
  const botonNotificacion = (texto) =>
    [...document.querySelectorAll('#lista-notificaciones button')].find(
      (b) => b.textContent === texto,
    );

  test('cada notificación tiene «Aceptar» y «Rechazar»', async () => {
    await cargarCon(json(SOLICITUDES));

    expect(
      [...document.querySelectorAll('#lista-notificaciones button')].map((b) => b.textContent),
    ).toEqual(['Aceptar', 'Rechazar']);
  });

  test('«Aceptar» responde la solicitud, confirma «Ahora sois amigos», baja el contador y da el foco al mensaje', async () => {
    await cargarYResponder(json({ id: 3, estado: 'ACEPTADA' }));

    botonNotificacion('Aceptar').click();
    await terminar();

    const [ruta, opciones] = window.fetch.mock.calls.find(([, o]) => o?.method === 'PATCH');
    expect(ruta).toBe('/api/amistades/3');
    expect(JSON.parse(opciones.body)).toEqual({ aceptar: true });
    expect($('#lista-notificaciones').textContent).toContain('Ahora sois amigos de luis');
    expect(
      $('#lista-notificaciones a[href="/paginas/social/usuario.html?nombre=luis"]'),
    ).not.toBeNull();
    expect($('#contador-notificaciones').classList.contains('d-none')).toBe(true);
    expect(document.activeElement.textContent).toContain('Ahora sois amigos');
  });

  test('«Rechazar» responde la solicitud y avisa de que se ha rechazado', async () => {
    await cargarYResponder(json(null));

    botonNotificacion('Rechazar').click();
    await terminar();

    const [, opciones] = window.fetch.mock.calls.find(([, o]) => o?.method === 'PATCH');
    expect(JSON.parse(opciones.body)).toEqual({ aceptar: false });
    expect($('#lista-notificaciones').textContent).toContain('Solicitud rechazada');
    expect($('#contador-notificaciones').classList.contains('d-none')).toBe(true);
  });

  test('si falla la respuesta muestra el error y deja volver a intentarlo', async () => {
    await cargarYResponder(() =>
      Promise.resolve({
        ok: false,
        status: 500,
        json: async () => ({ error: 'La solicitud de amistad ya no está pendiente' }),
      }),
    );

    botonNotificacion('Aceptar').click();
    await terminar();

    expect($('#lista-notificaciones').textContent).toContain(
      'La solicitud de amistad ya no está pendiente',
    );
    expect(botonNotificacion('Aceptar').disabled).toBe(false);
    expect($('#contador-notificaciones').textContent).toBe('1');
  });

  test('si la solicitud ya no se puede responder, dice por qué y deja de contar como pendiente', async () => {
    await cargarYResponder(() =>
      Promise.resolve({
        ok: false,
        status: 404,
        json: async () => ({ error: 'Solicitud no encontrada' }),
      }),
    );

    botonNotificacion('Aceptar').click();
    await terminar();

    expect($('#lista-notificaciones').textContent).toContain('Solicitud no encontrada');
    expect($('#lista-notificaciones button')).toBeNull();
    expect($('#contador-notificaciones').classList.contains('d-none')).toBe(true);
  });

  test('si otra parte de la página responde la solicitud, la campana la quita y actualiza el contador', async () => {
    await cargarCon(json(SOLICITUDES));

    document.dispatchEvent(new CustomEvent('solicitud-respondida', { detail: { id: 3 } }));

    expect($('#lista-notificaciones .notificacion')).toBeNull();
    expect($('#contador-notificaciones').classList.contains('d-none')).toBe(true);
    expect($('#sin-notificaciones').classList.contains('d-none')).toBe(false);
  });

  test('sin solicitudes oculta el contador y avisa de que no hay nada', async () => {
    await cargarCon(json([]));

    expect($('#contador-notificaciones').classList.contains('d-none')).toBe(true);
    expect($('#sin-notificaciones').classList.contains('d-none')).toBe(false);
  });

  test('si falla la petición la cabecera sigue funcionando', async () => {
    await cargarCon(() => Promise.reject(new TypeError('Failed to fetch')));

    expect($('#contador-notificaciones').classList.contains('d-none')).toBe(true);
  });

  test('un clic fuera cierra el desplegable', async () => {
    await cargarCon(json([]));
    $('details.menu-notificaciones').open = true;

    document.body.click();

    expect($('details.menu-notificaciones').open).toBe(false);
  });

  test('Escape cierra el desplegable y devuelve el foco al resumen', async () => {
    await cargarCon(json([]));
    const resumen = $('details.menu-notificaciones summary');
    $('details.menu-notificaciones').open = true;

    resumen.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    expect($('details.menu-notificaciones').open).toBe(false);
    expect(document.activeElement).toBe(resumen);
  });
});

describe('estado de las notificaciones', () => {
  async function abrir(fetch) {
    cargar('amigos');
    window.fetch = jest.fn(fetch);
    window.movimientoPausado = () => true;
    cargarScripts(['js/shared/api.js', 'js/shared/pantalla.js', 'js/shared/cabecera.js']);
    await terminar();
    await terminar();
    return $('#sin-notificaciones').textContent;
  }

  test('mientras no hay respuesta dice «Cargando…», no que esté vacía', async () => {
    expect(await abrir(() => new Promise(() => {}))).toBe('Cargando…');
  });

  test('si falla, lo dice', async () => {
    expect(await abrir(async () => ({ ok: false, status: 500, json: async () => ({}) }))).toBe(
      'No se han podido cargar las notificaciones.',
    );
  });

  test('vacía solo tras una respuesta correcta', async () => {
    expect(await abrir(async () => ({ ok: true, status: 200, json: async () => [] }))).toBe(
      'No tienes notificaciones nuevas.',
    );
  });
});
