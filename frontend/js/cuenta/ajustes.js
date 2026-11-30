// Página de ajustes (/paginas/cuenta/ajustes.html): edición de nombreUsuario, ciudad, foto, contraseña y animaciones.
// Se ejecuta nada más cargar la página. Usa `api` de shared/api.js, `ocultarCargando` de
// shared/pantalla.js, `activarPestanas` de shared/pestanas.js, `mostrarRequisitosPassword` de shared/password.js (CS-64)
// y `fijarMovimiento`/`movimientoPausado` de shared/movimiento.js.

activarPestanas(document.getElementById('pestanas-ajustes'));

const formulario = document.getElementById('form-perfil');
const cajaError = document.getElementById('error-perfil');
const cajaExito = document.getElementById('exito-perfil');
const estadoGuardado = document.getElementById('estado-guardado');
const campoNombre = document.getElementById('nombreUsuario');
const botonNombre = document.getElementById('cambiar-nombre');
// Nombre de usuario guardado: el que se envía al guardar la ciudad y con el que se compara lo escrito
let nombreGuardado = '';

// Pone en el formulario los datos del perfil que devuelve el backend
function mostrarPerfil(perfil) {
  campoNombre.value = perfil.nombreUsuario;
  nombreGuardado = perfil.nombreUsuario;
  botonNombre.hidden = true;
  document.getElementById('email').value = perfil.email;
  document.getElementById('ciudad').value = perfil.ciudad ?? '';

  if (perfil.foto) {
    document.getElementById('foto-perfil').src = perfil.foto;
  }
}

// Hasta que llega el perfil no se puede escribir: lo escrito se pisaría al rellenar
function bloquearCampos(bloqueado) {
  for (const id of ['nombreUsuario', 'ciudad', 'foto'])
    document.getElementById(id).disabled = bloqueado;
}

// Rellena el formulario con los datos actuales del perfil
async function cargarPerfil() {
  bloquearCampos(true);
  try {
    mostrarPerfil(await api('/perfil'));
    bloquearCampos(false);
  } catch (err) {
    alFallarCarga(err, cargarPerfil);
  } finally {
    ocultarCargando();
  }
}

// La ciudad se guarda sola al terminar de editarla (change). El nombre de usuario es la dirección del
// perfil: solo se envía al pulsar «Cambiar nombre» (P2). Si llega otro cambio mientras se guarda, se
// guarda otra vez al terminar.
let guardando = false;
let pendiente = false;
let enviarNombre = false;

campoNombre.addEventListener('input', () => {
  botonNombre.hidden = campoNombre.value.trim() === nombreGuardado;
});

botonNombre.addEventListener('click', () => {
  enviarNombre = true;
  formulario.requestSubmit();
});

formulario.addEventListener('change', (e) => {
  if (e.target !== campoNombre) formulario.requestSubmit();
});

// Enter en un campo termina su edición, igual que salir de él; en el nombre ya cambiado, equivale a
// «Cambiar nombre»
formulario.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
  e.preventDefault();
  if (e.target === campoNombre && !botonNombre.hidden) botonNombre.click();
  else e.target.blur();
});

formulario.addEventListener('submit', async (e) => {
  // Evita que el navegador envíe el formulario por su cuenta y recargue la página
  e.preventDefault();
  if (guardando) {
    pendiente = true;
    return;
  }
  guardando = true;
  cajaError.classList.add('d-none');
  estadoGuardado.textContent = 'Guardando…';

  const datos = {
    nombreUsuario: enviarNombre ? campoNombre.value : nombreGuardado,
    ciudad: document.getElementById('ciudad').value,
  };
  const cambiaNombre = enviarNombre;
  enviarNombre = false;

  try {
    // El backend devuelve el perfil ya guardado (sin espacios sobrantes y normalizado)
    const perfil = await api('/perfil', { method: 'PUT', body: JSON.stringify(datos) });
    // Un nombre a medio escribir se conserva mientras se guarda la ciudad
    const nombreEscrito = campoNombre.value;
    const ciudadElegida = document.getElementById('ciudad').value;
    mostrarPerfil(perfil);
    // Una ciudad cambiada durante la petición se conserva: se envía a continuación
    if (ciudadElegida !== datos.ciudad) document.getElementById('ciudad').value = ciudadElegida;
    if (!cambiaNombre && nombreEscrito.trim() !== perfil.nombreUsuario) {
      campoNombre.value = nombreEscrito;
      botonNombre.hidden = false;
    }
    estadoGuardado.textContent = 'Guardado';
  } catch (err) {
    // Se muestra el mensaje del backend tal cual
    estadoGuardado.textContent = '';
    cajaError.textContent = err.message;
    cajaError.classList.remove('d-none');
  }
  guardando = false;
  if (pendiente) {
    pendiente = false;
    formulario.requestSubmit();
  }
});

cargarPerfil();

// P1: la ciudad del perfil sigue siendo texto libre, pero se proponen las del catálogo de los planes
async function cargarCiudades() {
  try {
    const ciudades = await api('/ciudades');
    document
      .getElementById('lista-ciudades')
      .replaceChildren(...ciudades.map((c) => new Option(c.nombre)));
  } catch {
    // Sin catálogo se puede escribir igualmente
  }
}

cargarCiudades();

// P5: las animaciones del fondo se detienen solas a los 5 s; aquí se puede dejarlas pausadas o fijas
const interruptorAnimaciones = document.getElementById('pausar-animaciones');
interruptorAnimaciones.checked = movimientoPausado();
interruptorAnimaciones.addEventListener('change', () =>
  fijarMovimiento(interruptorAnimaciones.checked),
);

// Subida de la foto de perfil: se envía en cuanto se elige el archivo, con su propia petición
// (un archivo en lugar de JSON); el nombre y la ciudad se guardan por su lado.
const campoFoto = document.getElementById('foto');
const ayudaFoto = document.getElementById('ayuda-foto');
const textoAyudaFoto = ayudaFoto.textContent;
const cajaErrorFoto = document.getElementById('error-foto');
const cajaExitoFoto = document.getElementById('exito-foto');

campoFoto.addEventListener('change', async () => {
  // Si se cierra el selector sin elegir nada, no hay nada que subir
  if (!campoFoto.files.length) return;
  // Se ocultan los mensajes del intento anterior y se desactiva el campo mientras se sube
  cajaErrorFoto.classList.add('d-none');
  cajaExitoFoto.classList.add('d-none');
  campoFoto.disabled = true;
  ayudaFoto.textContent = 'Subiendo foto…';

  // FormData = formulario multipart; el backend espera el archivo en el campo `foto`
  const datos = new FormData();
  datos.append('foto', campoFoto.files[0]);

  try {
    // El backend valida formato y tamaño, la sube a Cloudinary y devuelve el perfil con la URL nueva
    const perfil = await api('/perfil/foto', { method: 'PUT', body: datos });
    // Solo la foto: lo que se esté escribiendo en el formulario no se toca
    if (perfil.foto) document.getElementById('foto-perfil').src = perfil.foto;
    cajaExitoFoto.textContent = 'Foto actualizada.';
    cajaExitoFoto.classList.remove('d-none');
  } catch (err) {
    // Se muestra el mensaje del backend tal cual (formato no permitido, más de 5 MB...)
    cajaErrorFoto.textContent = err.message;
    cajaErrorFoto.classList.remove('d-none');
  }
  // Se vacía el campo (así elegir otra vez el mismo archivo también lo sube) y se reactiva
  campoFoto.value = '';
  campoFoto.disabled = false;
  ayudaFoto.textContent = textoAyudaFoto;
});

// CS-64: cambiar la contraseña. Hay que dar la actual y repetir la nueva; los requisitos de la
// nueva se marcan mientras se escribe (el del nombre usa el que hay en el formulario del perfil).
const formPassword = document.getElementById('form-password');
const campoPasswordActual = document.getElementById('password-actual');
const campoPasswordNueva = document.getElementById('password-nueva');
const campoPasswordRepetida = document.getElementById('password-repetida');
const cajaErrorPassword = document.getElementById('error-password');
const cajaExitoPassword = document.getElementById('exito-password');
const botonPassword = formPassword.querySelector('button[type="submit"]');
const textoBotonPassword = botonPassword.textContent;

const marcarRequisitosPassword = mostrarRequisitosPassword(
  campoPasswordNueva,
  document.getElementById('requisitos-password'),
  () => document.getElementById('nombreUsuario').value,
);

function mostrarErrorPassword(mensaje) {
  cajaErrorPassword.textContent = mensaje;
  cajaErrorPassword.classList.remove('d-none');
}

formPassword.addEventListener('submit', async (e) => {
  e.preventDefault();
  cajaErrorPassword.classList.add('d-none');
  cajaExitoPassword.classList.add('d-none');

  if (campoPasswordNueva.value !== campoPasswordRepetida.value) {
    mostrarErrorPassword('Las dos contraseñas nuevas no coinciden.');
    return;
  }

  botonPassword.textContent = 'Cambiando…';
  botonPassword.disabled = true;
  botonPassword.setAttribute('aria-busy', 'true');
  try {
    await api('/perfil/password', {
      method: 'PUT',
      body: JSON.stringify({ actual: campoPasswordActual.value, nueva: campoPasswordNueva.value }),
    });
    formPassword.reset();
    marcarRequisitosPassword();
    cajaExitoPassword.textContent = 'Contraseña cambiada.';
    cajaExitoPassword.classList.remove('d-none');
  } catch (err) {
    // Lo escrito se mantiene para poder corregirlo
    mostrarErrorPassword(err.message);
  }
  botonPassword.textContent = textoBotonPassword;
  botonPassword.disabled = false;
  botonPassword.removeAttribute('aria-busy');
});
