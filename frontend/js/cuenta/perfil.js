// Página de mi perfil (/paginas/cuenta/perfil.html): cabecera con contadores y, en pestañas, mis experiencias,
// amigos y seguidores. Las solicitudes y los ajustes tienen su propia página.
// Se ejecuta nada más cargar la página. Usa `api` de shared/api.js, `listaConCargarMas`,
// `crearEnlacePerfil`, `mostrarErrorConReintento`, `ocultarMensaje` y `ocultarCargando` de shared/pantalla.js,
// `activarPestanas` de shared/pestanas.js y `mostrarExperienciasDe` de shared/experiencias.js (CS-44).

// Pone en la cabecera los datos del perfil que devuelve el backend
function mostrarPerfil(perfil) {
  document.getElementById('nombre-perfil').textContent = perfil.nombreUsuario;
  document.getElementById('ciudad-perfil').textContent = perfil.ciudad ?? '';
  mostrarExperienciasDe(perfil.nombreUsuario);

  if (perfil.foto) {
    document.getElementById('foto-perfil').src = perfil.foto;
  }
}

async function cargarPerfil() {
  try {
    mostrarPerfil(await api('/perfil'));
  } catch (err) {
    alFallarCarga(err, cargarPerfil);
  } finally {
    ocultarCargando();
  }
}

cargarPerfil();

activarPestanas(document.getElementById('pestanas-perfil'));

// Contador de experiencias de la cabecera: son las que hay cargadas en la rejilla (la API no da
// el total), con «+» si todavía queda otra página por cargar.
const listaExperiencias = document.getElementById('lista-experiencias');
const botonMasExperiencias = document.getElementById('mas-experiencias');
function contarExperiencias() {
  const cargadas = listaExperiencias.querySelectorAll('[data-id-elemento]').length;
  // Mientras carga se queda el «–»: un 0 sería un dato falso
  if (listaExperiencias.querySelector('.hueco-carga')) return;
  const hayMas = !botonMasExperiencias.classList.contains('d-none');
  document.getElementById('total-experiencias').textContent = hayMas ? `${cargadas}+` : cargadas;
}
const vigilante = new MutationObserver(contarExperiencias);
vigilante.observe(listaExperiencias, { childList: true });
vigilante.observe(botonMasExperiencias, { attributes: true, attributeFilter: ['class'] });

// Amigos y seguidores (CS-45): contadores y listados paginados del perfil propio.
const cajaErrorRelaciones = document.getElementById('error-relaciones');
const PERSONAS_POR_PAGINA = 20;

// Comparten caja: «Reintentar» repite todo lo que haya fallado, no solo lo último
const porReintentar = new Set();
function mostrarErrorRelaciones(err, reintentar) {
  porReintentar.add(reintentar);
  mostrarErrorConReintento(cajaErrorRelaciones, err.message, () => {
    const pendientes = [...porReintentar];
    porReintentar.clear();
    pendientes.forEach((repetir) => repetir());
  });
}

// Un listado con «Cargar más» de 'amigos' o 'seguidores' (ver shared/pantalla.js)
function crearListadoPersonas(tipo, idLista, idVacio, idBoton, crear = crearFilaPersona) {
  return listaConCargarMas({
    lista: document.getElementById(idLista),
    vacio: document.getElementById(idVacio),
    botonMas: document.getElementById(idBoton),
    pedir: async (cursor) => {
      ocultarMensaje(cajaErrorRelaciones);
      const despuesDe = cursor === null ? '' : `&despuesDe=${cursor}`;
      const { personas, siguiente } = await api(
        `/perfil/${tipo}?limite=${PERSONAS_POR_PAGINA}${despuesDe}`,
      );
      return { elementos: personas, siguiente };
    },
    crear,
    alFallar: mostrarErrorRelaciones,
  });
}

const listadoAmigos = crearListadoPersonas('amigos', 'lista-amigos', 'sin-amigos', 'mas-amigos');
// CS-77: cada seguidor lleva un botón «Quitar» dentro de su fila, como Aceptar/Rechazar en
// Notificaciones. El botón no puede ir dentro del enlace, así que la fila es un div con los dos.
function crearFilaSeguidor(persona) {
  const quitar = document.createElement('button');
  quitar.type = 'button';
  quitar.className = 'btn btn-sm btn-outline-danger';
  quitar.textContent = 'Quitar';
  quitar.addEventListener('click', () => abrirQuitarSeguidor(persona));

  const fila = document.createElement('div');
  fila.className = 'list-group-item d-flex align-items-center gap-3 fila-seguidor';
  const enlace = crearFilaPersona(persona);
  enlace.classList.remove('list-group-item', 'list-group-item-action');
  enlace.classList.add('flex-grow-1', 'fila-persona-enlace');
  fila.replaceChildren(enlace, quitar);
  return fila;
}

const listadoSeguidores = crearListadoPersonas(
  'seguidores',
  'lista-seguidores',
  'sin-seguidores',
  'mas-seguidores',
  crearFilaSeguidor,
);
const listadoSeguidos = crearListadoPersonas(
  'seguidos',
  'lista-seguidos',
  'sin-seguidos',
  'mas-seguidos',
); // CS-72

// Pide los contadores de amigos y seguidores.
async function cargarContadores() {
  try {
    const resumen = await api('/perfil/resumen');
    document.getElementById('total-amigos').textContent = resumen.amigos;
    document.getElementById('total-seguidores').textContent = resumen.seguidores;
    rotularContador('total-amigos', resumen.amigos, 'amigo', 'amigos');
    rotularContador('total-seguidores', resumen.seguidores, 'seguidor', 'seguidores');
    document.getElementById('total-seguidos').textContent = resumen.seguidos;
  } catch (err) {
    mostrarErrorRelaciones(err, cargarContadores);
  }
}

// CS-77: confirmación de «Quitar» a un seguidor. Tras borrarlo se recargan contador y lista.
const dialogoQuitar = document.getElementById('dialogo-quitar-seguidor');
const errorQuitar = document.getElementById('error-quitar-seguidor');
let seguidorAQuitar = null;

function abrirQuitarSeguidor(persona) {
  seguidorAQuitar = persona;
  document.getElementById('nombre-quitar-seguidor').textContent = persona.nombreUsuario;
  ocultarMensaje(errorQuitar);
  dialogoQuitar.showModal();
}

document
  .getElementById('cancelar-quitar-seguidor')
  .addEventListener('click', () => dialogoQuitar.close());
document.getElementById('confirmar-quitar-seguidor').addEventListener('click', async () => {
  try {
    await api(`/seguimientos/seguidores/${seguidorAQuitar.id}`, { method: 'DELETE' });
  } catch (err) {
    mostrarMensaje(errorQuitar, err.message);
    return;
  }
  dialogoQuitar.close();
  cargarContadores();
  listadoSeguidores.reiniciar();
});

// Al abrir la página (y al reintentar): los contadores y la primera página de cada listado, cada cosa
// por su lado para que un fallo no impida ver las demás.
function cargarRelaciones() {
  porReintentar.clear();
  ocultarMensaje(cajaErrorRelaciones);
  cargarContadores();
  listadoAmigos.reiniciar();
  listadoSeguidores.reiniciar();
  listadoSeguidos.reiniciar();
}

cargarRelaciones();
