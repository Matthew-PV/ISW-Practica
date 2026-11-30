/**
 * @jest-environment jsdom
 */
// CS-77: la página de notificaciones (/paginas/social/notificaciones.html): solo las solicitudes de
// amistad pendientes, con «Aceptar» y «Rechazar». Al responder, la solicitud desaparece.
const fs = require('node:fs');
const path = require('node:path');
const { cargarScripts } = require('../helpers/pantalla');

const FRONTEND = path.join(__dirname, '..', '..', '..', 'frontend');
const HTML = fs.readFileSync(path.join(FRONTEND, 'paginas/social/notificaciones.html'), 'utf8');
const SCRIPTS = ['js/shared/api.js', 'js/shared/pantalla.js', 'js/social/notificaciones.js'];
const solicitud = (id, nombre) => ({
  id,
  solicitante: { id: id + 100, nombreUsuario: nombre, foto: '/img/foto-por-defecto.svg' },
});

const respuesta = (status, cuerpo) =>
  Promise.resolve({ ok: status < 400, status, json: async () => cuerpo });
const $ = (selector) => document.querySelector(selector);
const oculto = (selector) => $(selector).classList.contains('d-none');
const terminar = () => new Promise((resolve) => setTimeout(resolve, 0));
const boton = (texto, n = 0) =>
  [...document.querySelectorAll('#lista-notificaciones button')].filter(
    (b) => b.textContent === texto,
  )[n];

// `lista`: lo que devuelve el servidor al pedir las solicitudes; `patch`: qué contesta al responder
async function abrir({ lista = [solicitud(10, 'luis')], patch = () => respuesta(200, null) } = {}) {
  document.documentElement.innerHTML = HTML;
  window.fetch = jest.fn((ruta, opciones) => {
    if (ruta === '/api/amistades/solicitudes') {
      return typeof lista === 'function' ? lista() : respuesta(200, lista);
    }
    if (opciones?.method === 'PATCH') return patch();
    return respuesta(404, { error: `Ruta no simulada: ${ruta}` });
  });
  cargarScripts(SCRIPTS);
  await terminar();
}

test('lista las solicitudes pendientes con su nombre, un enlace al perfil y los dos botones', async () => {
  await abrir({ lista: [solicitud(10, 'luis'), solicitud(11, 'marta')] });

  expect($('#lista-notificaciones').children).toHaveLength(2);
  expect($('#lista-notificaciones').textContent).toContain('luis');
  expect($('#lista-notificaciones a').getAttribute('href')).toBe(
    '/paginas/social/usuario.html?nombre=luis',
  );
  expect(boton('Aceptar')).toBeTruthy();
  expect(boton('Rechazar')).toBeTruthy();
  expect(oculto('#sin-notificaciones')).toBe(true);
});

test('solo pide solicitudes de amistad: no hay otro tipo de notificación ni historial', async () => {
  await abrir();

  expect(window.fetch.mock.calls.map(([ruta]) => ruta)).toEqual(['/api/amistades/solicitudes']);
});

test('el nombre se escribe como texto y nunca se interpreta como HTML', async () => {
  await abrir({ lista: [solicitud(10, '<b>luis</b>')] });

  expect($('#lista-notificaciones').textContent).toContain('<b>luis</b>');
  expect($('#lista-notificaciones b')).toBeNull();
});

test('aceptar pide el PATCH, quita la solicitud y avisa al resto de la página', async () => {
  await abrir({ lista: [solicitud(10, 'luis'), solicitud(11, 'marta')] });
  const aviso = jest.fn();
  document.addEventListener('solicitud-respondida', aviso);

  boton('Aceptar', 0).click();
  await terminar();

  const [ruta, opciones] = window.fetch.mock.calls.find(([, o]) => o?.method === 'PATCH');
  expect(ruta).toBe('/api/amistades/10');
  expect(JSON.parse(opciones.body)).toEqual({ aceptar: true });
  expect($('#lista-notificaciones').children).toHaveLength(1);
  expect($('#lista-notificaciones').textContent).not.toContain('luis');
  expect(aviso).toHaveBeenCalledTimes(1);
  expect(aviso.mock.calls[0][0].detail).toEqual({ id: 10, aceptada: true });
});

test('rechazar pide el PATCH con aceptar falso y quita la solicitud', async () => {
  await abrir();

  boton('Rechazar').click();
  await terminar();

  const [, opciones] = window.fetch.mock.calls.find(([, o]) => o?.method === 'PATCH');
  expect(JSON.parse(opciones.body)).toEqual({ aceptar: false });
  expect($('#lista-notificaciones').children).toHaveLength(0);
});

test('al responder la última se ve el estado vacío con su ilustración', async () => {
  await abrir();
  expect(oculto('#sin-notificaciones')).toBe(true);

  boton('Aceptar').click();
  await terminar();

  expect(oculto('#sin-notificaciones')).toBe(false);
  expect($('#sin-notificaciones img').getAttribute('src')).toBe('/img/vacio-solicitudes.svg');
});

test('sin solicitudes se ve el estado vacío con la ilustración de solicitudes', async () => {
  await abrir({ lista: [] });

  expect(oculto('#sin-notificaciones')).toBe(false);
  expect($('#sin-notificaciones img').getAttribute('src')).toBe('/img/vacio-solicitudes.svg');
  expect($('#lista-notificaciones').children).toHaveLength(0);
});

test('si responder falla, la solicitud sigue y se muestra el motivo', async () => {
  await abrir({ patch: () => respuesta(500, { error: 'Error temporal' }) });

  boton('Aceptar').click();
  await terminar();

  expect($('#lista-notificaciones').children).toHaveLength(1);
  expect(boton('Aceptar').disabled).toBe(false);
  expect(oculto('#error-notificaciones')).toBe(false);
  expect($('#error-notificaciones').textContent).toContain('Error temporal');
});

test('si la solicitud ya no existe, se vuelve a pedir la lista', async () => {
  await abrir({ patch: () => respuesta(404, { error: 'Solicitud no encontrada' }) });
  window.fetch.mockClear();

  boton('Aceptar').click();
  await terminar();

  expect(window.fetch.mock.calls.map(([ruta]) => ruta)).toContain('/api/amistades/solicitudes');
  expect($('#error-notificaciones').textContent).toContain('Solicitud no encontrada');
});

test('si falla la carga se avisa con «Reintentar», que vuelve a pedirla', async () => {
  let intentos = 0;
  await abrir({
    lista: () =>
      ++intentos === 1
        ? respuesta(500, { error: 'Error temporal' })
        : respuesta(200, [solicitud(10, 'luis')]),
  });

  expect($('#error-notificaciones').textContent).toContain('Error temporal');
  expect(oculto('#sin-notificaciones')).toBe(true);

  [...$('#error-notificaciones').querySelectorAll('button')]
    .find((b) => b.textContent === 'Reintentar')
    .click();
  await terminar();

  expect($('#lista-notificaciones').children).toHaveLength(1);
  expect(oculto('#error-notificaciones')).toBe(true);
});
