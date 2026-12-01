// Lugares de un plan en el formulario de mis planes (CS-50, CS-73): buscador de lugares de la
// ciudad, lista de elegidos con su nota y orden, y mapa con ambos.
// Lo usa js/cuenta/mis-planes.js, que lo carga antes y llama a crearLugaresDelPlan() una vez.
// Usa `api` de shared/api.js, `buscarLugares`, `lugaresDe` y `crearFichaLugar` de shared/lugares.js
// y `crearMapaLugares` de shared/mapa.js.

// - `campoCiudad`: el campo de ciudad del formulario, que fija a qué ciudad pertenecen los lugares.
// - `buscarCiudad(texto)`: la ciudad del catálogo que corresponde a lo escrito, o undefined.
// - `obtenerCiudades()`: el catálogo de ciudades, que llega después de crear el selector.
// Devuelve lo que necesita el formulario:
// - `preparar(experiencia)`: vacía el apartado al abrir el formulario y, al editar, carga sus lugares.
// - `hayCambios()`: si los lugares han cambiado desde que se abrió.
// - `avisarSiOtraCiudad()`: avisa y devuelve true si hay lugares de otra ciudad que la escrita.
// - `paraEnviar(editando)`: los lugares que hay que enviar, o undefined si no hay que enviarlos.
function crearLugaresDelPlan({ campoCiudad, buscarCiudad, obtenerCiudades }) {
  const MAXIMO_LUGARES = 20;
  const campoLugar = document.getElementById('buscar-lugar');
  const botonBuscarLugar = document.getElementById('boton-buscar-lugar');
  const mensajeLugares = document.getElementById('mensaje-lugares');
  const listaResultados = document.getElementById('resultados-lugares');
  const listaElegidos = document.getElementById('lugares-elegidos');
  const mapaFormulario = crearMapaLugares(document.getElementById('mapa-lugares'));
  // Lugares elegidos, con su nota. Es null mientras no se conocen los del plan que se edita:
  // entonces no se envían, para no borrarlos.
  let lugaresElegidos = [];
  let lugaresIniciales = '[]';
  // Ciudad a la que pertenecen los lugares elegidos
  let ciudadLugares = null;
  let resultadosLugares = [];
  // Descartan las respuestas que llegan después de abrir otro plan o de hacer otra búsqueda
  let cargaLugares = 0;
  let busquedaLugares = 0;

  const avisarLugares = (texto) => {
    mensajeLugares.textContent = texto;
  };

  // Aviso si hay lugares de una ciudad distinta de la escrita; vacío si todo cuadra
  function avisoOtraCiudad() {
    if (!lugaresElegidos?.length || !ciudadLugares) return '';
    if (buscarCiudad(campoCiudad.value) === ciudadLugares) return '';
    return `Estos lugares son de ${ciudadLugares.nombre}: quítalos o vuelve a esa ciudad.`;
  }

  function botonLugar(texto, nombre, alPulsar) {
    const elemento = document.createElement('button');
    elemento.type = 'button';
    elemento.className = 'btn btn-outline-primary btn-sm';
    elemento.textContent = texto;
    elemento.setAttribute('aria-label', `${texto} ${nombre}`);
    elemento.addEventListener('click', alPulsar);
    return elemento;
  }

  function elementoLugar(lugar, ...extras) {
    const elemento = document.createElement('li');
    const ficha = crearFichaLugar(lugar);
    ficha.querySelector('.ficha-lugar-datos').append(...extras);
    elemento.append(ficha);
    return elemento;
  }

  // CS-73: los elegidos y, atenuados, los resultados que aún no lo están
  function pintarMapa() {
    const elegidos = lugaresElegidos ?? [];
    const porElegir = resultadosLugares.flatMap((lugar, posicion) =>
      elegidos.some((otro) => otro.proveedorId === lugar.proveedorId)
        ? []
        : [{ lugar, atenuado: true, alPulsar: () => seleccionarResultado(posicion) }],
    );
    mapaFormulario.mostrar([...elegidos.map((lugar) => ({ lugar })), ...porElegir]);
  }

  // Marca en la lista el resultado pulsado en el mapa y le lleva el foco
  function seleccionarResultado(posicion) {
    [...listaResultados.children].forEach((elemento, i) => {
      elemento.firstElementChild.classList.toggle('ficha-lugar-seleccionada', i === posicion);
    });
    listaResultados.children[posicion].querySelector('button').focus();
  }

  function pintarResultados() {
    listaResultados.replaceChildren(
      ...resultadosLugares.map((lugar) => {
        const elegido = lugaresElegidos.some((otro) => otro.proveedorId === lugar.proveedorId);
        const anadir = botonLugar(elegido ? 'Añadido' : 'Añadir', lugar.nombre, () =>
          anadirLugar(lugar),
        );
        anadir.disabled = elegido || lugaresElegidos.length >= MAXIMO_LUGARES;
        const acciones = document.createElement('div');
        acciones.className = 'acciones-lugar';
        acciones.append(anadir);
        return elementoLugar(lugar, acciones);
      }),
    );
    pintarMapa();
  }

  function pintarElegidos() {
    const lugares = lugaresElegidos ?? [];
    listaElegidos.replaceChildren(
      ...lugares.map((lugar, posicion) => {
        const nota = document.createElement('textarea');
        nota.className = 'form-control form-control-sm mt-2';
        nota.rows = 2;
        nota.maxLength = 300;
        nota.placeholder = 'Nota (opcional)';
        nota.setAttribute('aria-label', `Nota sobre ${lugar.nombre}`);
        nota.value = lugar.nota;
        nota.addEventListener('input', () => {
          lugar.nota = nota.value;
        });
        const subir = botonLugar('Subir', lugar.nombre, () => moverLugar(posicion, posicion - 1));
        subir.disabled = posicion === 0;
        const bajar = botonLugar('Bajar', lugar.nombre, () => moverLugar(posicion, posicion + 1));
        bajar.disabled = posicion === lugares.length - 1;
        const quitar = botonLugar('Quitar', lugar.nombre, () => quitarLugar(posicion));
        const acciones = document.createElement('div');
        acciones.className = 'acciones-lugar';
        acciones.append(subir, bajar, quitar);
        return elementoLugar(lugar, nota, acciones);
      }),
    );
    pintarMapa();
  }

  function anadirLugar(lugar) {
    const aviso = avisoOtraCiudad();
    if (aviso) {
      avisarLugares(aviso);
      return;
    }
    if (!lugaresElegidos.length) ciudadLugares = buscarCiudad(campoCiudad.value);
    lugaresElegidos.push({ ...lugar, nota: '' });
    pintarElegidos();
    pintarResultados();
    avisarLugares(`${lugar.nombre} añadido al plan.`);
  }

  function moverLugar(desde, hasta) {
    const [lugar] = lugaresElegidos.splice(desde, 1);
    lugaresElegidos.splice(hasta, 0, lugar);
    pintarElegidos();
    // El foco sigue al lugar movido
    listaElegidos.children[hasta].querySelector('button:not(:disabled)').focus();
  }

  function quitarLugar(posicion) {
    lugaresElegidos.splice(posicion, 1);
    pintarElegidos();
    pintarResultados();
    avisarLugares(avisoOtraCiudad());
    campoLugar.focus();
  }

  async function buscarEnFormulario() {
    const busqueda = ++busquedaLugares;
    const ciudad = buscarCiudad(campoCiudad.value);
    const texto = campoLugar.value.trim();
    resultadosLugares = [];
    pintarResultados();
    const aviso = !ciudad
      ? 'Elige primero la ciudad del plan.'
      : avisoOtraCiudad() || (!texto && 'Escribe qué lugar buscas.');
    if (aviso) {
      avisarLugares(aviso);
      return;
    }
    avisarLugares('Buscando…');
    try {
      const encontrados = await buscarLugares(texto, ciudad);
      if (busqueda !== busquedaLugares) return;
      resultadosLugares = encontrados;
      pintarResultados();
      const cuantos =
        encontrados.length === 1
          ? '1 lugar encontrado.'
          : `${encontrados.length} lugares encontrados.`;
      avisarLugares(
        encontrados.length ? cuantos : `No hay lugares con ese nombre en ${ciudad.nombre}.`,
      );
    } catch (err) {
      if (busqueda === busquedaLugares) avisarLugares(err.message);
    }
  }

  const activarBuscador = (activo) => {
    campoLugar.disabled = !activo;
    botonBuscarLugar.disabled = !activo;
  };

  // Vacía el apartado y, al editar, carga los lugares del plan
  async function prepararLugares(experiencia) {
    const carga = ++cargaLugares;
    busquedaLugares++;
    lugaresElegidos = experiencia ? null : [];
    lugaresIniciales = JSON.stringify(lugaresElegidos);
    ciudadLugares = null;
    resultadosLugares = [];
    campoLugar.value = '';
    listaResultados.replaceChildren();
    pintarElegidos();
    avisarLugares('');
    activarBuscador(!experiencia);
    if (!experiencia) return;
    try {
      const detalle = Array.isArray(experiencia.lugares)
        ? experiencia
        : await api(`/experiencias/${experiencia.id}`);
      const lugares = await lugaresDe(detalle);
      if (carga !== cargaLugares) return;
      lugaresElegidos = lugares.map(({ id, orden, ...lugar }) => ({
        ...lugar,
        nota: lugar.nota ?? '',
      }));
      lugaresIniciales = JSON.stringify(lugaresElegidos);
      ciudadLugares =
        obtenerCiudades().find((ciudad) => ciudad.id === experiencia.ciudadId) ?? null;
      pintarElegidos();
      activarBuscador(true);
    } catch (err) {
      if (carga === cargaLugares) avisarLugares(err.message);
    }
  }

  botonBuscarLugar.addEventListener('click', buscarEnFormulario);
  campoLugar.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    buscarEnFormulario();
  });
  // Los resultados eran de la ciudad anterior
  campoCiudad.addEventListener('input', () => {
    if (lugaresElegidos === null) return;
    busquedaLugares++;
    resultadosLugares = [];
    pintarResultados();
    avisarLugares(avisoOtraCiudad());
  });

  return {
    preparar: prepararLugares,
    hayCambios: () => JSON.stringify(lugaresElegidos) !== lugaresIniciales,
    avisarSiOtraCiudad() {
      const aviso = avisoOtraCiudad();
      if (aviso) avisarLugares(aviso);
      return Boolean(aviso);
    },
    paraEnviar(editando) {
      const cambiaron = JSON.stringify(lugaresElegidos) !== lugaresIniciales;
      if (lugaresElegidos && (!editando ? lugaresElegidos.length > 0 : cambiaron)) {
        return lugaresElegidos.map((lugar) => ({ ...lugar, nota: lugar.nota.trim() }));
      }
    },
  };
}

window.crearLugaresDelPlan = crearLugaresDelPlan;
