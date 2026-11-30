
/**
 * @jest-environment jsdom
 */

// Formulario de crear y editar experiencias en Mis planes.
// C1-C9: ciudad, categoría, momento, visibilidad, vista previa,
// contador, descarte de cambios, edición y creación.
// CS-53: duración y tarifa.
// Navegador simulado con jsdom y servidor simulado con fetch.

const { leer, cargarScripts } = require('../helpers/pantalla');

const HTML = leer('paginas/cuenta/mis-planes.html');
const SCRIPTS = [
  'js/shared/api.js',
  'js/shared/pantalla.js',
  'js/shared/lugares.js', 'js/shared/mapa.js', 'js/shared/planes.js', 'js/shared/momentos.js', 'js/cuenta/mis-planes.js',
];

const PERFIL = {
  id: 1,
  nombreUsuario: 'ana',
  ciudad: 'Madrid',
};

const CIUDADES = [
  { id: 1, nombre: 'Algiers', pais: 'Argelia' },
  { id: 2, nombre: 'Lisbon', pais: 'Portugal' },
  { id: 3, nombre: 'Madrid', pais: 'España' },
  { id: 4, nombre: 'Paris', pais: 'Francia' },
];

const OPCIONES = {
  categorias: [
    'Gastronomía',
    'Cultura',
    'Naturaleza',
    'Noche',
    'Deporte',
    'Rincones',
  ],
  momentos: [
    {
      grupo: 'Franja del día',
      valores: ['Por la mañana', 'Atardecer'],
    },
    {
      grupo: 'Estación',
      valores: ['Verano'],
    },
  ],
};

const EXPERIENCIA = {
  id: 10,
  titulo: 'Paseo en barca',
  descripcion: 'Una hora por el Tajo',
  ciudadId: 2,
  ciudad: {
    id: 2,
    nombre: 'Lisbon',
    pais: 'Portugal',
  },
  tipo: 'Naturaleza',
  momentos: ['Atardecer', 'Verano'],
  visibilidad: 'AMIGOS',
  duracionMinutos: 180,
  tarifa: '25.50',
};

const respuesta = (status, cuerpo) =>
  Promise.resolve({
    ok: status < 400,
    status,
    json: async () => cuerpo,
  });

const $ = (selector) => document.querySelector(selector);

const terminar = () =>
  new Promise((resolve) => {
    setTimeout(resolve, 0);
  });

const marcado = (nombre) =>
  $(`input[name="${nombre}"]:checked`)?.value;

const escribir = (selector, texto) => {
  $(selector).value = texto;
  $(selector).dispatchEvent(
    new Event('input', { bubbles: true })
  );
};

const elegir = (nombre, valor) => {
  const opcion = $(
    `input[name="${nombre}"][value="${valor}"]`
  );

  opcion.checked = true;

  opcion.dispatchEvent(
    new Event('change', { bubbles: true })
  );
};

const enviar = () =>
  $('#form-experiencia').dispatchEvent(
    new Event('submit', {
      bubbles: true,
      cancelable: true,
    })
  );

let creada;

// Simulación del navegador y las respuestas de la API.
async function abrir(busqueda = '') {
  window.history.replaceState(
    {},
    '',
    `/paginas/cuenta/mis-planes.html${busqueda}`
  );

  document.documentElement.innerHTML = HTML;

  for (const dialogo of document.querySelectorAll('dialog')) {
    dialogo.showModal = jest.fn(() => {
      dialogo.open = true;
    });

    dialogo.close = jest.fn(() => {
      dialogo.open = false;
    });
  }

  creada = {
    ...EXPERIENCIA,
    id: 99,
    titulo: 'Mercadillo',
    ciudadId: 3,
    ciudad: CIUDADES[2],
    tipo: 'Rincones',
  };

  window.fetch = jest.fn((ruta, opciones = {}) => {
    if (ruta === '/api/perfil') {
      return respuesta(200, PERFIL);
    }

    if (ruta === '/api/ciudades') {
      return respuesta(200, CIUDADES);
    }

    if (ruta === '/api/experiencias/opciones') {
      return respuesta(200, OPCIONES);
    }

    if (ruta === '/api/experiencias?autor=ana') {
      return respuesta(200, {
        experiencias: [EXPERIENCIA],
        siguiente: null,
      });
    }

    if (ruta === '/api/experiencias/10' && !opciones.method) {
      return respuesta(200, EXPERIENCIA);
    }

    if (ruta === '/api/experiencias/10') {
      return respuesta(200, {
        ...EXPERIENCIA,
        ...JSON.parse(opciones.body),
      });
    }

    if (ruta === '/api/experiencias') {
      return respuesta(201, creada);
    }

    throw new Error(`Petición inesperada: ${ruta}`);
  });

  cargarScripts(SCRIPTS);

  await terminar();
  await terminar();
  await terminar();
}

const cuerpoEnviado = () =>
  JSON.parse(
    window.fetch.mock.calls.find(
      ([, opciones]) => opciones?.method
    )[1].body
  );

// =====================================================
// C1: CIUDAD CON AUTOCOMPLETADO
// =====================================================

describe('C1: ciudad con autocompletado', () => {
  beforeEach(() => abrir());

  test('una experiencia nueva propone la ciudad del perfil', () => {
    $('#boton-nueva').click();

    expect($('#ciudad').value).toBe('Madrid (España)');
  });

  test('la lista sugiere primero la ciudad del perfil y las ya usadas', () => {
    const sugerencias = [
      ...document.querySelectorAll('#lista-ciudades option'),
    ].map((opcion) => opcion.value);

    expect(sugerencias).toEqual([
      'Madrid (España)',
      'Lisbon (Portugal)',
      'Algiers (Argelia)',
      'Paris (Francia)',
    ]);
  });

  test('al enviar se manda el id de la ciudad escrita', async () => {
    $('#boton-nueva').click();

    escribir('#titulo', 'Mercadillo');
    escribir('#descripcion', 'Puestos de segunda mano');
    elegir('tipo', 'Rincones');
    escribir('#ciudad', 'Paris (Francia)');

    enviar();
    await terminar();

    expect(cuerpoEnviado()).toMatchObject({
      ciudadId: 4,
      tipo: 'Rincones',
    });
  });

  test('una ciudad inexistente se marca y no se envía', async () => {
    $('#boton-nueva').click();

    escribir('#ciudad', 'Atlántida');

    enviar();
    await terminar();

    expect(
      $('#ciudad').getAttribute('aria-invalid')
    ).toBe('true');

    expect(
      $('#mensaje-ciudad').textContent
    ).toMatch(/elige una ciudad de la lista/i);

    expect(
      window.fetch.mock.calls.some(
        ([, opciones]) => opciones?.method
      )
    ).toBe(false);
  });
});

// =====================================================
// C2, C3, C4: CATEGORÍA, MOMENTO Y VISIBILIDAD
// =====================================================

describe('C2, C3 y C4: categoría, momento y visibilidad', () => {
  beforeEach(() => abrir());

  test('hay una etiqueta por categoría y es obligatorio elegir una', () => {
    const categorias = [
      ...document.querySelectorAll('input[name="tipo"]'),
    ];

    expect(
      categorias.map((opcion) => opcion.value)
    ).toEqual(OPCIONES.categorias);

    expect(
      categorias[0].closest('label').dataset.categoria
    ).toBe('gastronomia');

    expect(categorias[0].required).toBe(true);
  });

  test('la visibilidad ofrece tres opciones y Pública por defecto', () => {
    $('#boton-nueva').click();

    const opciones = [
      ...document.querySelectorAll(
        'input[name="visibilidad"]'
      ),
    ];

    expect(
      opciones.map((opcion) => opcion.value)
    ).toEqual([
      'PUBLICA',
      'AMIGOS',
      'PRIVADA',
    ]);

    expect(marcado('visibilidad')).toBe('PUBLICA');

    expect(
      opciones[2].closest('label').textContent
    ).toContain('Solo tú');
  });

  test('al editar se recuperan las opciones guardadas', () => {
    $('.tarjeta-experiencia .boton-editar').click();

    expect(marcado('tipo')).toBe('Naturaleza');
    expect(marcado('visibilidad')).toBe('AMIGOS');
    expect($('#ciudad').value).toBe('Lisbon (Portugal)');
  });

  test('el orden incluye duración y tarifa de CS-53', () => {
    const orden = [
      ...document.querySelectorAll(
        '#form-experiencia [data-campo]'
      ),
    ].map((campo) => campo.dataset.campo);

    expect(orden).toEqual([
      'titulo',
      'tipo',
      'ciudad',
      'descripcion',
      'duracionMinutos',
      'tarifa',
      'momentos',
      'lugares',
      'visibilidad',
    ]);
  });
});

// =====================================================
// CS-56: VARIOS MOMENTOS ADECUADOS
// =====================================================

describe('CS-56: varios momentos adecuados en un menú desplegable', () => {
  beforeEach(() => abrir());

  const botonMomentos = () => $('#menu-momentos .menu-momentos-boton');
  const panelMomentos = () => $('#menu-momentos .menu-momentos-panel');
  const quitarMomentos = () => $('#menu-momentos .menu-momentos-quitar');
  const momentosMarcados = () =>
    [...document.querySelectorAll('input[name="momentos"]:checked')].map((opcion) => opcion.value);

  test('cerrado muestra «Sin indicar»; dentro, los momentos agrupados y sin conmutador', () => {
    $('#boton-nueva').click();

    expect(botonMomentos().textContent).toBe('Sin indicar');
    expect(botonMomentos().getAttribute('aria-expanded')).toBe('false');
    expect(panelMomentos().hidden).toBe(true);
    const grupos = [...document.querySelectorAll('#menu-momentos .grupo-momento-titulo')]
      .map((titulo) => titulo.textContent);
    expect(grupos).toEqual(['Franja del día', 'Estación']);
    expect($('input[name="momentos"]').type).toBe('checkbox');
    expect(momentosMarcados()).toEqual([]);
    expect($('#menu-momentos .menu-momentos-modo')).toBeNull();
  });

  test('se abre con el botón, admite varios y el botón los resume', () => {
    $('#boton-nueva').click();
    botonMomentos().click();
    expect(panelMomentos().hidden).toBe(false);
    expect(botonMomentos().getAttribute('aria-expanded')).toBe('true');

    elegir('momentos', 'Atardecer');
    elegir('momentos', 'Verano');
    expect(momentosMarcados()).toEqual(['Atardecer', 'Verano']);
    expect(botonMomentos().textContent).toBe('Atardecer, Verano');

    elegir('momentos', 'Por la mañana');
    expect(botonMomentos().textContent).toBe('3 elegidos');
  });

  test('«Quitar selección» desmarca todos y vuelve a «Sin indicar»', () => {
    $('#boton-nueva').click();
    expect(quitarMomentos().disabled).toBe(true);
    elegir('momentos', 'Verano');
    expect(quitarMomentos().disabled).toBe(false);

    quitarMomentos().click();

    expect(momentosMarcados()).toEqual([]);
    expect(botonMomentos().textContent).toBe('Sin indicar');
  });

  test('Escape o un clic fuera cierran el menú', () => {
    $('#boton-nueva').click();
    botonMomentos().click();
    $('input[name="momentos"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(panelMomentos().hidden).toBe(true);

    botonMomentos().click();
    $('#titulo').click();
    expect(panelMomentos().hidden).toBe(true);
  });

  test('al crear se envía la lista de momentos marcados', async () => {
    $('#boton-nueva').click();
    escribir('#titulo', 'Ruta cultural');
    escribir('#descripcion', 'Recorrido guiado');
    elegir('tipo', 'Cultura');
    elegir('momentos', 'Verano');
    elegir('momentos', 'Atardecer');

    enviar();
    await terminar();

    expect(cuerpoEnviado().momentos).toEqual(['Atardecer', 'Verano']);
    expect(cuerpoEnviado()).not.toHaveProperty('momentoAdecuado');
  });

  test('sin momentos se envía una lista vacía', async () => {
    $('#boton-nueva').click();
    escribir('#titulo', 'Ruta cultural');
    escribir('#descripcion', 'Recorrido guiado');
    elegir('tipo', 'Cultura');

    enviar();
    await terminar();

    expect(cuerpoEnviado().momentos).toEqual([]);
  });

  test('al editar se recuperan los momentos guardados', () => {
    $('.tarjeta-experiencia .boton-editar').click();

    expect(momentosMarcados()).toEqual(['Atardecer', 'Verano']);
    expect(botonMomentos().textContent).toBe('Atardecer, Verano');
  });
});

// =====================================================
// CS-53: DURACIÓN Y TARIFA
// =====================================================

describe('CS-53: duración y tarifa', () => {
  beforeEach(() => abrir());

  test('los campos existen con los límites correctos', () => {
    expect($('#duracion-minutos')).not.toBeNull();
    expect($('#tarifa')).not.toBeNull();

    expect($('#duracion-minutos').min).toBe('1');
    expect($('#duracion-minutos').step).toBe('1');

    expect($('#tarifa').min).toBe('0');
    expect($('#tarifa').step).toBe('0.01');
  });

  test('al crear se envían duración y tarifa a la API', async () => {
    $('#boton-nueva').click();

    escribir('#titulo', 'Ruta cultural');
    escribir('#descripcion', 'Recorrido guiado');
    elegir('tipo', 'Cultura');
    escribir('#duracion-minutos', '180');
    escribir('#tarifa', '25.50');

    enviar();
    await terminar();

    expect(cuerpoEnviado()).toMatchObject({
      duracionMinutos: 180,
      tarifa: '25.50',
    });
  });

  test('al editar se recuperan los valores guardados', () => {
    $('.tarjeta-experiencia .boton-editar').click();

    expect($('#duracion-minutos').value).toBe('180');
    expect(Number($('#tarifa').value)).toBe(25.5);
  });

  test('la vista previa muestra duración y tarifa', () => {
    $('#boton-nueva').click();

    escribir('#duracion-minutos', '90');
    escribir('#tarifa', '12.50');

    const texto = $(
      '#vista-previa .card-subtitle'
    ).textContent;

    expect(texto).toContain('90 min');
    expect(texto).toContain('12,50');
  });

  test('los campos son opcionales y se envían como null', async () => {
    $('#boton-nueva').click();

    escribir('#titulo', 'Paseo gratuito');
    escribir(
      '#descripcion',
      'Paseo sin duración especificada'
    );
    elegir('tipo', 'Naturaleza');

    enviar();
    await terminar();

    expect(cuerpoEnviado()).toMatchObject({
      duracionMinutos: null,
      tarifa: null,
    });
  });
});

// =====================================================
// C5 Y C6: VISTA PREVIA Y DESCRIPCIÓN
// =====================================================

describe('C5 y C6: vista previa y descripción', () => {
  beforeEach(() => abrir());

  test('la vista previa se actualiza al escribir', () => {
    $('#boton-nueva').click();

    escribir('#titulo', 'Escalada en la Pedriza');
    elegir('tipo', 'Deporte');

    const tarjeta = $(
      '#vista-previa .tarjeta-experiencia'
    );

    expect(
      tarjeta.querySelector('.card-title').textContent
    ).toBe('Escalada en la Pedriza');

    expect(
      tarjeta.querySelector('.bloque-categoria')
        .dataset.categoria
    ).toBe('deporte');

    expect(tarjeta.querySelector('button, a')).toBeNull();
  });

  test('la descripción tiene pista y contador', () => {
    $('#boton-nueva').click();

    escribir('#descripcion', 'Lleva agua');

    expect(
      $('#contador-descripcion').textContent
    ).toBe('10 caracteres');

    expect(
      $('#descripcion').getAttribute('aria-describedby')
    ).toContain('ayuda-descripcion');
  });
});

// =====================================================
// C7: NO PERDER CAMBIOS
// =====================================================

describe('C7: no perder lo escrito', () => {
  beforeEach(() => abrir());

  test('Cancelar sin cambios cierra sin preguntar', () => {
    $('#boton-nueva').click();
    $('#boton-cancelar').click();

    expect(
      $('#dialogo-experiencia').close
    ).toHaveBeenCalled();

    expect(
      $('#dialogo-descartar').showModal
    ).not.toHaveBeenCalled();
  });

  test('Cancelar con cambios permite seguir editando', () => {
    $('#boton-nueva').click();
    escribir('#titulo', 'Algo a medias');

    $('#boton-cancelar').click();

    expect(
      $('#dialogo-descartar').showModal
    ).toHaveBeenCalled();

    expect(
      $('#dialogo-experiencia').close
    ).not.toHaveBeenCalled();

    $('#seguir-editando').click();

    expect($('#titulo').value).toBe('Algo a medias');

    expect(
      $('#dialogo-experiencia').close
    ).not.toHaveBeenCalled();
  });

  test('Esc pregunta antes de descartar', () => {
    $('#boton-nueva').click();
    escribir('#titulo', 'Algo a medias');

    const esc = new Event('cancel', {
      cancelable: true,
    });

    $('#dialogo-experiencia').dispatchEvent(esc);

    expect(esc.defaultPrevented).toBe(true);

    expect(
      $('#dialogo-descartar').showModal
    ).toHaveBeenCalled();
  });

  test('Descartar cierra el formulario', () => {
    $('#boton-nueva').click();
    escribir('#titulo', 'Algo a medias');
    $('#boton-cancelar').click();
    $('#confirmar-descartar').click();

    expect(
      $('#dialogo-experiencia').close
    ).toHaveBeenCalled();
  });
});

// =====================================================
// C8: EDITAR DESDE EL DETALLE
// =====================================================

describe('C8: editar desde el detalle', () => {
  const locationReal = window.location;

  afterEach(() => {
    Object.defineProperty(window, 'location', {
      value: locationReal,
      configurable: true,
      writable: true,
    });
  });

  const vigilarNavegacion = () => {
    Object.defineProperty(window, 'location', {
      value: {
        pathname: '/paginas/cuenta/mis-planes.html',
        search: '',
        href: 'http://localhost/paginas/cuenta/mis-planes.html',
        replace: jest.fn(),
      },
      configurable: true,
      writable: true,
    });
  };

  test('editar y guardar vuelve al detalle', async () => {
    await abrir('?editar=10');

    expect(window.location.search).toBe('');

    vigilarNavegacion();
    enviar();
    await terminar();

    expect(window.location.replace).toHaveBeenCalledWith(
      '/paginas/experiencias/experiencia.html?id=10'
    );
  });

  test('editar y cancelar vuelve al detalle', async () => {
    await abrir('?editar=10');

    vigilarNavegacion();
    $('#boton-cancelar').click();

    expect(window.location.replace).toHaveBeenCalledWith(
      '/paginas/experiencias/experiencia.html?id=10'
    );
  });

  test('nuevo abre formulario y limpia la URL', async () => {
    await abrir('?nuevo=1');

    expect(
      $('#dialogo-experiencia').showModal
    ).toHaveBeenCalled();

    expect(window.location.search).toBe('');
  });
});

// =====================================================
// C9: AVISO TRAS CREAR
// =====================================================

describe('C9: tras crear', () => {
  beforeEach(() => abrir());

  test('aparece aviso con enlace y foco tras publicar', async () => {
    $('#boton-nueva').click();

    escribir('#titulo', 'Mercadillo');
    escribir('#descripcion', 'Puestos de segunda mano');
    elegir('tipo', 'Rincones');

    enviar();
    await terminar();

    const aviso = $('#aviso-creada');

    expect(
      aviso.classList.contains('d-none')
    ).toBe(false);

    const enlace = aviso.querySelector('a');

    expect(enlace.textContent).toBe('Ver plan');

    expect(enlace.getAttribute('href')).toBe(
      '/paginas/experiencias/experiencia.html?id=99'
    );

    expect(document.activeElement).toBe(enlace);

    expect(
      $('#cargando').textContent
    ).not.toContain('Cargando');
  });

  test('mientras guarda no se puede cancelar y el aviso se puede cerrar', async () => {
    $('#boton-nueva').click();
    escribir('#titulo', 'Mercadillo');
    escribir('#descripcion', 'Puestos de segunda mano');
    elegir('tipo', 'Rincones');

    enviar();
    expect($('#boton-cancelar').disabled).toBe(true);
    await terminar();

    expect($('#boton-cancelar').disabled).toBe(false);
    $('#cerrar-aviso').click();
    expect($('#aviso-creada').classList.contains('d-none')).toBe(true);
  });

  test('el botón cambia entre Publicar y Guardar', () => {
    $('#boton-nueva').click();

    expect(
      $('#form-experiencia button[type="submit"]')
        .textContent.trim()
    ).toBe('Publicar plan');

    $('.tarjeta-experiencia .boton-editar').click();

    expect(
      $('#form-experiencia button[type="submit"]')
        .textContent.trim()
    ).toBe('Guardar cambios');
  });
});

describe('Formulario: no se publica ni se pierde sin querer', () => {
  const pulsar = (elemento, key) => elemento.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

  test.each(['#titulo', '#ciudad'])('Enter en %s no envía el formulario', async (campo) => {
    await abrir('?editar=10');

    expect(pulsar($(campo), 'Enter')).toBe(false);
  });

  test('Escape con cambios pregunta antes de cerrar, por muchas veces que se pulse', async () => {
    await abrir('?editar=10');
    escribir('#titulo', 'Otro título');

    expect(pulsar($('#titulo'), 'Escape')).toBe(false);
    expect(pulsar($('#titulo'), 'Escape')).toBe(false);
    expect($('#titulo').closest('dialog').open).toBe(true);
  });

  test('recargar o salir con cambios sin guardar pide confirmación', async () => {
    // Solo el aviso de esta carga: la ventana de jsdom conserva los de las pruebas anteriores
    const escuchar = jest.spyOn(window, 'addEventListener');
    await abrir('?editar=10');
    const avisar = escuchar.mock.calls.filter(([tipo]) => tipo === 'beforeunload').at(-1)[1];
    escuchar.mockRestore();
    const salir = () => {
      const evento = new Event('beforeunload', { cancelable: true });
      avisar(evento);
      return evento.defaultPrevented;
    };
    expect(salir()).toBe(false);

    escribir('#titulo', 'Otro título');
    expect(salir()).toBe(true);
  });
});
