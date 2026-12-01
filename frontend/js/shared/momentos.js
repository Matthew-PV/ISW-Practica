// Menú desplegable de momentos adecuados (CS-56 y CS-10): un botón que resume lo elegido y, al abrirlo,
// los momentos agrupados como pastillas de selección múltiple y «Quitar selección».
// Lo usan: js/cuenta/mis-planes.js (formulario de un plan) y js/experiencias/explorar.js (filtro).
//
// - `raiz`: el elemento donde se pinta el menú.
// - `momentos`: los grupos de GET /experiencias/opciones, [{ grupo, valores }].
// - `vacio`: el texto del botón cuando no hay nada marcado («Sin indicar», «Cualquiera»).
// - `conModo`: añade el conmutador «Alguno» / «Todos» del filtro de Explorar.
// Devuelve { leer, marcar, leerModo, marcarModo }: la lista marcada (en el orden del menú), una función
// para marcar otra y el modo de coincidencia ('alguno' o 'todos').
// Cada cambio lanza un evento `change` que sube por el documento, como cualquier casilla.
function crearMenuMomentos(raiz, { momentos, vacio, conModo = false }) {
  raiz.classList.add('menu-momentos');
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'menu-momentos-boton';
  boton.id = `${raiz.id}-boton`;
  boton.setAttribute('aria-expanded', 'false');

  const panel = document.createElement('div');
  panel.className = 'menu-momentos-panel';
  panel.id = `${raiz.id}-panel`;
  panel.hidden = true;
  boton.setAttribute('aria-controls', panel.id);

  for (const { grupo, valores } of momentos) {
    const titulo = document.createElement('p');
    titulo.className = 'grupo-momento-titulo';
    titulo.textContent = grupo;
    const fila = document.createElement('div');
    fila.className = 'opciones-pastilla mb-2';
    fila.setAttribute('role', 'group');
    fila.setAttribute('aria-label', grupo);
    for (const valor of valores) {
      const etiqueta = document.createElement('label');
      etiqueta.className = 'pastilla-opcion';
      const casilla = document.createElement('input');
      casilla.type = 'checkbox';
      casilla.name = 'momentos';
      casilla.value = valor;
      etiqueta.append(casilla, valor);
      fila.append(etiqueta);
    }
    panel.append(titulo, fila);
  }

  const pie = document.createElement('div');
  pie.className = 'menu-momentos-pie';
  let modo = 'alguno';
  const botonesModo = [];
  if (conModo) {
    const caja = document.createElement('span');
    caja.className = 'menu-momentos-modo';
    caja.setAttribute('role', 'group');
    caja.setAttribute('aria-label', 'Coincidir con');
    for (const [clave, texto] of [
      ['alguno', 'Alguno'],
      ['todos', 'Todos'],
    ]) {
      const botonModo = document.createElement('button');
      botonModo.type = 'button';
      botonModo.dataset.modo = clave;
      botonModo.textContent = texto;
      botonModo.addEventListener('click', () => {
        marcarModo(clave);
        raiz.dispatchEvent(new Event('change', { bubbles: true }));
      });
      botonesModo.push(botonModo);
      caja.append(botonModo);
    }
    const rotulo = document.createElement('span');
    rotulo.append('Coincidir con ', caja);
    pie.append(rotulo);
  }
  const quitar = document.createElement('button');
  quitar.type = 'button';
  quitar.className = 'btn btn-link menu-momentos-quitar';
  quitar.textContent = 'Quitar selección';
  pie.append(quitar);
  panel.append(pie);
  raiz.replaceChildren(boton, panel);

  const casillas = () => [...panel.querySelectorAll('input[name="momentos"]')];
  const leer = () =>
    casillas()
      .filter((casilla) => casilla.checked)
      .map((casilla) => casilla.value);

  // El botón resume lo marcado: hasta dos por su nombre y, si hay más, cuántos
  function resumir() {
    const lista = leer();
    boton.textContent =
      lista.length === 0
        ? vacio
        : lista.length <= 2
          ? lista.join(', ')
          : `${lista.length} elegidos`;
    quitar.disabled = lista.length === 0;
  }

  // Un valor guardado que ya no está en el menú se ignora
  function marcar(lista) {
    for (const casilla of casillas()) casilla.checked = lista.includes(casilla.value);
    resumir();
  }

  // «Alguno»: planes con cualquiera de los momentos marcados; «Todos»: con todos ellos
  function marcarModo(nuevo) {
    modo = nuevo === 'todos' ? 'todos' : 'alguno';
    for (const botonModo of botonesModo)
      botonModo.setAttribute('aria-pressed', String(botonModo.dataset.modo === modo));
  }

  const abrir = (si) => {
    panel.hidden = !si;
    boton.setAttribute('aria-expanded', String(si));
  };

  boton.addEventListener('click', () => abrir(panel.hidden));
  panel.addEventListener('change', resumir);
  quitar.addEventListener('click', () => {
    marcar([]);
    raiz.dispatchEvent(new Event('change', { bubbles: true }));
  });
  document.addEventListener('click', (e) => {
    if (!raiz.contains(e.target)) abrir(false);
  });
  // Escape cierra solo el menú, no el diálogo que lo contiene
  raiz.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || panel.hidden) return;
    e.preventDefault();
    e.stopPropagation();
    abrir(false);
    boton.focus();
  });

  marcarModo(modo);
  resumir();
  return { leer, marcar, leerModo: () => modo, marcarModo };
}

// Global también cuando las pruebas cargan el archivo como módulo (como en shared/pantalla.js)
Object.assign(window, { crearMenuMomentos });
