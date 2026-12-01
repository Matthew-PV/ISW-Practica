/**
 * @jest-environment jsdom
 */
// CS-76, objetivo 2: la página «Página no encontrada» (frontend/no-encontrada.html) tiene el diseño
// de PlanB: estilos comunes, logo, ilustración, mensaje y enlaces a Inicio y Explorar, sin scripts en línea.
const fs = require('node:fs');
const path = require('node:path');

const FRONTEND = path.join(__dirname, '..', '..', '..', 'frontend');
const HTML = fs.readFileSync(path.join(FRONTEND, 'no-encontrada.html'), 'utf8');

beforeEach(() => {
  document.documentElement.innerHTML = HTML;
});

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

test('está en español y su título dice que la página no existe', () => {
  expect(HTML).toMatch(/<html lang="es">/);
  expect(document.title).toBe('PlanB · Página no encontrada');
});

test('carga las hojas de estilo comunes de PlanB', () => {
  const hojas = $$('link[rel="stylesheet"]').map((link) => link.getAttribute('href'));
  ['tokens', 'base', 'componentes', 'cabecera', 'animaciones'].forEach((nombre) => {
    expect(hojas).toContain(`/css/nucleo/${nombre}.css`);
  });
});

test('muestra el logo, la ilustración, el título y el mensaje', () => {
  expect($('a[href="/"] img[alt="PlanB"]')).not.toBeNull();
  expect($('.estado-vacio img').getAttribute('src')).toBe('/img/vacio-error.svg');
  expect($('.estado-vacio img').getAttribute('alt')).toBe('');
  expect($('h1').textContent).toBe('Página no encontrada');
  expect($('main').textContent).toContain('no existe');
});

test('ofrece ir al inicio y a explorar planes como botones', () => {
  const inicio = $$('main a').find((a) => a.textContent.includes('Ir al inicio'));
  const explorar = $$('main a').find((a) => a.textContent.includes('Explorar planes'));

  expect(inicio.getAttribute('href')).toBe('/');
  expect(inicio.classList.contains('btn')).toBe(true);
  expect(explorar.getAttribute('href')).toBe('/paginas/experiencias/explorar.html');
  expect(explorar.classList.contains('btn')).toBe(true);
});

test('no lleva scripts en línea y carga movimiento.js una sola vez', () => {
  const scripts = $$('script');
  expect(scripts.every((script) => script.getAttribute('src'))).toBe(true);
  expect(scripts.filter((s) => s.getAttribute('src') === '/js/shared/movimiento.js')).toHaveLength(
    1,
  );
});
