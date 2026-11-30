// Página de una experiencia: título, descripción y ficha. Las valoraciones están en
// js/experiencias/valoraciones.js, que la página carga antes.
// CS-53: muestra duración en minutos y tarifa en euros.
// CS-50: fichas de sus lugares, con shared/lugares.js.
// CS-30: si no existe o no es visible, muestra «Contenido no disponible».
// «Útil» está desactivado y «Reportar» avisa de que no envía nada, hasta CS-02 y CS-04.

const parametros = new URLSearchParams(window.location.search);
const experienciaId = parametros.get('id');
let miUsuarioId = null;

const mensajeEstado = document.getElementById('mensaje-estado');
const contenidoExperiencia = document.getElementById('contenido-experiencia');
const tituloEl = document.getElementById('detalle-titulo');
const autorEl = document.getElementById('detalle-autor');
const ciudadEl = document.getElementById('detalle-ciudad');
const visibilidadEl = document.getElementById('detalle-visibilidad');
const tipoEl = document.getElementById('detalle-tipo');
const momentoEl = document.getElementById('detalle-momento');
const descEl = document.getElementById('detalle-descripcion');
const cajaFormulario = document.getElementById('caja-formulario-valoracion');
const listaComentarios = document.getElementById('lista-comentarios');
const listaAmigos = document.getElementById('lista-valoraciones-amigos');
const cajaResumen = document.getElementById('resumen-valoraciones');
const cajaMiValoracion = document.getElementById('mi-valoracion');

// CS-53: elementos de duración y tarifa.
const duracionEl = document.getElementById('detalle-duracion');
const tarifaEl = document.getElementById('detalle-tarifa');
const filaDuracion = document.getElementById('fila-duracion');
const filaTarifa = document.getElementById('fila-tarifa');

// «Volver» conserva la página anterior cuando pertenece a PlanB.
function rutaDeVuelta() {
  try {
    const origen = new URL(document.referrer);
    if (
      origen.origin === window.location.origin &&
      !origen.pathname.startsWith('/paginas/acceso/') &&
      origen.pathname !== window.location.pathname
    ) {
      return origen.pathname + origen.search;
    }
  } catch {
    // Enlace directo sin página anterior.
  }
  return '/paginas/cuenta/bienvenida.html';
}

// Al volver de editar (js/cuenta/mis-planes.js) se confirma el guardado
function avisarSiSeEdito() {
  if (sessionStorage.getItem('planb-plan-editado') !== experienciaId) return;
  sessionStorage.removeItem('planb-plan-editado');
  document.getElementById('aviso-cambios').classList.remove('d-none');
}
avisarSiSeEdito();
// Si el navegador recupera la pantalla anterior, se recarga para no enseñar el plan sin los cambios
window.addEventListener('pageshow', (e) => {
  if (e.persisted && sessionStorage.getItem('planb-plan-editado') === experienciaId)
    window.location.reload();
});

// CS-77: borrar mi plan, tras confirmarlo. Al terminar se va a Mis planes.
const dialogoBorrar = document.getElementById('dialogo-borrar-plan');
const errorBorrar = document.getElementById('error-borrar-plan');
document.getElementById('boton-borrar').addEventListener('click', () => {
  ocultarMensaje(errorBorrar);
  dialogoBorrar.showModal();
});
document
  .getElementById('cancelar-borrar-plan')
  .addEventListener('click', () => dialogoBorrar.close());
document.getElementById('confirmar-borrar-plan').addEventListener('click', async () => {
  try {
    await api(`/experiencias/${experienciaId}`, { method: 'DELETE' });
    window.location.href = '/paginas/cuenta/mis-planes.html';
  } catch (error) {
    mostrarMensaje(errorBorrar, error.message);
  }
});

const enlaceVolver = document.getElementById('enlace-volver');
enlaceVolver.href = rutaDeVuelta();
// Si hay una pantalla de PlanB detrás, se retrocede en el historial: vuelve como estaba (filtros,
// pestaña y posición) en lugar de abrirse de cero
enlaceVolver.addEventListener('click', (e) => {
  const referente = document.referrer;
  if (
    referente.startsWith(`${window.location.origin}/`) &&
    !referente.includes('/paginas/acceso/') &&
    window.history.length > 1
  ) {
    e.preventDefault();
    window.history.back();
  }
});

// Los saltos dentro de la página («Valorar», «Cambiar», «Saltar al contenido») no añaden entradas al
// historial, para que «Volver» vuelva a la primera
document.addEventListener('click', (e) => {
  const salto = e.target.closest?.('a[href^="#"]');
  if (!salto) return;
  e.preventDefault();
  window.location.replace(salto.getAttribute('href'));
});

// CS-53: muestra los datos disponibles.
// Las experiencias antiguas pueden tener ambos campos a null.
function pintarDuracionTarifa(experiencia) {
  const tieneDuracion = experiencia.duracionMinutos != null;
  const tieneTarifa = experiencia.tarifa != null;

  filaDuracion.hidden = !tieneDuracion;
  filaTarifa.hidden = !tieneTarifa;

  duracionEl.textContent = tieneDuracion ? formatearDuracion(experiencia.duracionMinutos) : '';
  tarifaEl.textContent = tieneTarifa ? formatearTarifa(experiencia.tarifa) : '';
}

let mapaDetalle;

// CS-50: una ficha por lugar, en el orden del autor y con su nota. Sin lugares no hay apartado.
async function mostrarLugares(experiencia) {
  const seccion = document.getElementById('seccion-lugares');
  try {
    const lugares = await lugaresDe(experiencia);
    document.getElementById('lista-lugares').replaceChildren(
      ...lugares.map((lugar) => {
        const elemento = document.createElement('li');
        const ficha = crearFichaLugar(lugar);
        if (lugar.nota) {
          const nota = document.createElement('p');
          nota.className = 'ficha-lugar-nota';
          nota.textContent = lugar.nota;
          ficha.querySelector('.ficha-lugar-datos').append(nota);
        }
        elemento.append(ficha);
        return elemento;
      }),
    );
    seccion.hidden = !lugares.length;
    // CS-73: con el apartado ya visible, para que el mapa conozca su tamaño
    mapaDetalle ??= crearMapaLugares(document.getElementById('mapa-lugares'));
    mapaDetalle.mostrar(lugares.map((lugar) => ({ lugar })));
  } catch (error) {
    document.getElementById('mensaje-lugares').textContent = error.message;
    seccion.hidden = false;
  }
}

async function cargarPaginaExperiencia() {
  if (!experienciaId) {
    mostrarError('No se ha especificado ningún plan.');
    return;
  }

  try {
    const [experiencia, yo] = await Promise.all([
      api(`/experiencias/${experienciaId}`),
      api('/auth/yo'),
    ]);

    miUsuarioId = yo.id;

    mensajeEstado.classList.add('d-none');
    contenidoExperiencia.classList.remove('d-none');

    tituloEl.textContent = experiencia.titulo;
    document
      .getElementById('detalle-categoria')
      .replaceChildren(crearBloqueCategoria(experiencia.tipo));

    if (experiencia.autor) {
      crearEnlacePerfil(autorEl, experiencia.autor, miUsuarioId);
    } else {
      autorEl.textContent = 'Usuario anónimo';
    }

    // CS-74: la ciudad lleva a sus planes en Explorar
    if (experiencia.ciudad?.id) {
      const enlaceCiudad = document.createElement('a');
      enlaceCiudad.href = `/paginas/experiencias/explorar.html?ciudad=${experiencia.ciudad.id}`;
      enlaceCiudad.textContent = experiencia.ciudad.nombre;
      ciudadEl.replaceChildren(enlaceCiudad);
    } else {
      ciudadEl.textContent = experiencia.ciudad?.nombre || 'Ciudad desconocida';
    }

    document.getElementById('btn-copiar-enlace').dataset.visibilidad = experiencia.visibilidad;
    const etiqueta = ETIQUETAS_VISIBILIDAD[experiencia.visibilidad];
    if (etiqueta) {
      visibilidadEl.className = etiqueta.clase;
      visibilidadEl.textContent = etiqueta.texto;
    }

    descEl.textContent = experiencia.descripcion;
    document.title = `PlanB · ${experiencia.titulo}`;
    tipoEl.textContent = experiencia.tipo || 'Sin indicar';
    // CS-56: un plan puede tener varios momentos; sin ninguno, la fila no aparece
    const momentos = experiencia.momentos ?? [];
    momentoEl.textContent = momentos.join(', ');
    document.getElementById('fila-momento').hidden = momentos.length === 0;

    // CS-53: presentar duración y tarifa.
    pintarDuracionTarifa(experiencia);

    // El hueco del resumen se reserva mientras llega, para que lo de debajo no salte
    document.getElementById('resumen-vacio').hidden = true;
    document.getElementById('resumen-cifras').hidden = true;
    cajaResumen.append(crearHuecoCarga());
    cajaResumen.hidden = false;
    valoraciones.cargarResumen();
    mostrarLugares(experiencia);

    const autorId = experiencia.autorId || (experiencia.autor && experiencia.autor.id);

    if (autorId !== yo.id) {
      cajaFormulario.classList.remove('d-none');
      document.getElementById('enlace-valorar').classList.remove('d-none');
      valoraciones.cargarMiValoracion();
    } else {
      document.getElementById('boton-editar').href =
        `/paginas/cuenta/mis-planes.html?editar=${experiencia.id}`;
      document.getElementById('caja-editar').classList.remove('d-none');
    }

    // Las listas no se enseñan hasta saber qué pestaña toca, para no cambiarla a la vista
    const listas = [listaAmigos, listaComentarios];
    listas.forEach((lista) => lista.classList.add('invisible'));
    await valoraciones.cargarListas();

    if (
      !listaAmigos.querySelector('[data-id-elemento]') &&
      listaComentarios.querySelector('[data-id-elemento]')
    ) {
      pestanas.seleccionar(document.getElementById('pestana-todas'));
    }
    listas.forEach((lista) => lista.classList.remove('invisible'));
  } catch (error) {
    if (!tratarErrorDeAcceso(error)) {
      mostrarError(error.message);
      mostrarErrorConReintento(mensajeEstado, error.message, () => window.location.reload());
    }
  }
}

function mostrarError(mensaje) {
  mensajeEstado.className = 'alert alert-danger';
  mensajeEstado.setAttribute('role', 'alert');
  mensajeEstado.textContent = mensaje;
  contenidoExperiencia.classList.add('d-none');
}

// CS-30: no mostrar datos de una experiencia inaccesible.
function mostrarNoDisponible() {
  tituloEl.textContent = '';
  autorEl.textContent = '';
  autorEl.removeAttribute('href');
  ciudadEl.textContent = '';
  visibilidadEl.textContent = '';
  tipoEl.textContent = '';
  momentoEl.textContent = '';
  descEl.textContent = '';
  document.getElementById('lista-lugares').replaceChildren();
  mapaDetalle?.mostrar([]);

  // CS-53: ocultar también duración y tarifa.
  duracionEl.textContent = '';
  tarifaEl.textContent = '';
  filaDuracion.hidden = true;
  filaTarifa.hidden = true;

  cajaResumen.hidden = true;
  cajaMiValoracion.hidden = true;
  document.getElementById('mi-valoracion-contenido').replaceChildren();
  listaComentarios.replaceChildren();
  listaAmigos.replaceChildren();

  mostrarError('Contenido no disponible');
}

function tratarErrorDeAcceso(error) {
  if (error.status === 404) {
    mostrarNoDisponible();
    return true;
  }
  // Al guardar ya se ha avisado sin salir (shared/api.js): se enseña el error y no se pierde lo escrito
  if (error.status === 401 && !error.sesionAvisada) {
    irAlLogin();
    return true;
  }
  return false;
}

const pestanas = activarPestanas(document.querySelector('[role="tablist"]'));

const valoraciones = iniciarValoraciones({
  experienciaId,
  obtenerUsuarioId: () => miUsuarioId,
  alFallarAcceso: tratarErrorDeAcceso,
});

// Iniciar la página.
cargarPaginaExperiencia();
