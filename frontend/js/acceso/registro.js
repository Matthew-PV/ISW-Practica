// Página de registro (/paginas/acceso/registro.html). Usa `api` de shared/api.js y `mostrarRequisitosPassword`
// de shared/password.js (CS-64).

const formulario = document.getElementById('form-registro');
const cajaError = document.getElementById('error-registro');
const boton = formulario.querySelector('button[type="submit"]');
const textoBoton = boton.textContent;

const ERROR_CARGA_CAPTCHA =
  'No se ha podido cargar el CAPTCHA. Revisa tu conexión y recarga la página.';
const ERROR_VERIFICAR_CAPTCHA = 'No se ha podido verificar el CAPTCHA. Inténtalo de nuevo.';

// Muestra un mensaje de error encima del botón
function mostrarError(mensaje) {
  cajaError.textContent = mensaje;
  cajaError.classList.remove('d-none');
}

// Si el script de Turnstile no llega (sin red, bloqueado...), su `error` no sube hasta window,
// pero se puede escuchar en la fase de captura. Sin esto el formulario se quedaría sin CAPTCHA
// y sin ningún aviso.
window.addEventListener(
  'error',
  (e) => {
    if (
      e.target instanceof HTMLScriptElement &&
      e.target.src.startsWith('https://challenges.cloudflare.com/')
    ) {
      mostrarError(ERROR_CARGA_CAPTCHA);
    }
  },
  true,
);

// CAPTCHA del registro (Cloudflare Turnstile). Lo llama el script de Turnstile al cargarse
// (parámetro onload en /paginas/acceso/registro.html); la clave pública la da el servidor.
// Pinta el CAPTCHA dentro del elemento con id "captcha" del formulario.
async function iniciarCaptcha() {
  try {
    const { siteKey } = await api('/auth/captcha');
    // Sin clave pública el servidor está mal configurado (falta TURNSTILE_SITE_KEY en .env)
    if (!siteKey) throw new Error('Falta la clave del CAPTCHA');
    turnstile.render('#captcha', {
      sitekey: siteKey,
      language: 'es',
      // Turnstile avisa aquí de los fallos del propio CAPTCHA (red, clave no válida...)
      'error-callback': () => mostrarError(ERROR_VERIFICAR_CAPTCHA),
      // Si después se resuelve, sobra ese aviso (los errores del servidor se mantienen)
      callback: () => {
        if (cajaError.textContent === ERROR_VERIFICAR_CAPTCHA) cajaError.classList.add('d-none');
      },
    });
  } catch {
    mostrarError(ERROR_CARGA_CAPTCHA);
  }
}

// Mensaje de cada campo cuando está mal (vacío, o el email sin formato). Los demás requisitos del nombre
// y de la contraseña los marca la lista de requisitos y los comprueba el servidor.
const REGLAS_CAMPOS = {
  nombreUsuario: { vacio: 'Escribe un nombre de usuario.' },
  email: {
    vacio: 'Escribe tu email.',
    formato: 'Escribe un email válido, por ejemplo nombre@ejemplo.com.',
  },
  password: { vacio: 'Escribe una contraseña.' },
};

// Comprueba un campo y pone o quita su mensaje junto a él. Devuelve true si está bien.
function validarCampo(id) {
  const campo = document.getElementById(id);
  const mensaje = document.getElementById(`mensaje-${id}`);
  const reglas = REGLAS_CAMPOS[id];
  let texto = '';
  if (campo.value.trim() === '') texto = reglas.vacio;
  else if (reglas.formato && !campo.checkValidity()) texto = reglas.formato;

  mensaje.textContent = texto;
  mensaje.classList.toggle('d-none', !texto);
  if (texto) campo.setAttribute('aria-invalid', 'true');
  else campo.removeAttribute('aria-invalid');
  return !texto;
}

// Se valida al salir de cada campo, no mientras se escribe
for (const id of Object.keys(REGLAS_CAMPOS)) {
  document.getElementById(id).addEventListener('blur', () => validarCampo(id));
}

// Al pulsar «Crear cuenta» se envían los datos y la respuesta del CAPTCHA al backend
formulario.addEventListener('submit', async (e) => {
  // Evita que el navegador envíe el formulario por su cuenta y recargue la página
  e.preventDefault();
  // Con campos mal no se llama al servidor: se marcan todos y el foco va al primero
  const malos = Object.keys(REGLAS_CAMPOS).filter((id) => !validarCampo(id));
  if (malos.length > 0) {
    mostrarError('Revisa los campos marcados.');
    document.getElementById(malos[0]).focus();
    return;
  }
  // Se oculta el error del intento anterior y se desactiva el botón para no enviar dos veces.
  // El botón muestra que el registro está en curso
  cajaError.classList.add('d-none');
  boton.textContent = 'Creando cuenta…';
  boton.disabled = true;
  boton.setAttribute('aria-busy', 'true');

  const datos = {
    nombreUsuario: document.getElementById('nombreUsuario').value,
    email: document.getElementById('email').value,
    password: document.getElementById('password').value,
    // undefined si el CAPTCHA aún no se ha resuelto; el backend lo rechaza en ese caso
    captcha: window.turnstile?.getResponse(),
  };

  try {
    // Si todo es correcto, el backend crea la cuenta, inicia la sesión y se pasa a la bienvenida
    await api('/auth/registro', { method: 'POST', body: JSON.stringify(datos) });
    window.location.href = destinoTrasAcceso();
  } catch (err) {
    // Se muestra el mensaje del backend y se vuelve a habilitar el botón para reintentar
    mostrarError(err.message);
    boton.disabled = false;
    boton.textContent = textoBoton;
    boton.removeAttribute('aria-busy');
    // Cada respuesta del CAPTCHA solo vale una vez: tras un error hay que resolverlo de nuevo
    window.turnstile?.reset();
  }
});

conservarVuelta('iniciar-sesion.html');

// CS-64: requisitos de la contraseña, marcados mientras se escribe. El de «sin el nombre de
// usuario» depende también del nombre, así que se vuelve a marcar cuando este cambia.
const campoNombre = document.getElementById('nombreUsuario');
const marcarRequisitos = mostrarRequisitosPassword(
  document.getElementById('password'),
  document.getElementById('requisitos-password'),
  () => campoNombre.value,
);
campoNombre.addEventListener('input', marcarRequisitos);

// La llama el script de Turnstile al cargarse (onload=iniciarCaptcha en /paginas/acceso/registro.html), así que
// tiene que estar en window también cuando las pruebas cargan este archivo como módulo.
window.iniciarCaptcha = iniciarCaptcha;
