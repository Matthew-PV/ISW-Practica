// Menú desplegable de momentos adecuados (CS-56): un botón que resume lo elegido y, al abrirlo,
// los momentos agrupados como pastillas de selección múltiple y «Quitar selección».
// Lo usa: js/cuenta/mis-planes.js (formulario de un plan).
//
// - `raiz`: el elemento donde se pinta el menú.
// - `momentos`: los grupos de GET /experiencias/opciones, [{ grupo, valores }].
// - `vacio`: el texto del botón cuando no hay nada marcado («Sin indicar»).
// Devuelve { leer, marcar }: la lista marcada (en el orden del menú) y una función para marcar otra.
// Cada cambio lanza un evento `change` que sube por el documento, como cualquier casilla.
function crearMenuMomentos(raiz, { momentos, vacio }) {
  raiz.classList.add('menu-momentos');
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'menu-momentos-boton';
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
  const quitar = document.createElement('button');
  quitar.type = 'button';
  quitar.className = 'btn btn-link menu-momentos-quitar';
  quitar.textContent = 'Quitar selección';
  pie.append(quitar);
  panel.append(pie);
  raiz.replaceChildren(boton, panel);

  const casillas = () => [...panel.querySelectorAll('input[name="momentos"]')];
  const leer = () => casillas().filter((casilla) => casilla.checked).map((casilla) => casilla.value);

  // El botón resume lo marcado: hasta dos por su nombre y, si hay más, cuántos
  function resumir() {
    const lista = leer();
    boton.textContent = lista.length === 0 ? vacio : lista.length <= 2 ? lista.join(', ') : `${lista.length} elegidos`;
    quitar.disabled = lista.length === 0;
  }

  // Un valor guardado que ya no está en el menú se ignora
  function marcar(lista) {
    for (const casilla of casillas()) casilla.checked = lista.includes(casilla.value);
    resumir();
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

  resumir();
  return { leer, marcar };
}

// Global también cuando las pruebas cargan el archivo como módulo (como en shared/pantalla.js)
Object.assign(window, { crearMenuMomentos });
