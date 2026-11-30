// Acceso a la tabla Usuario en MySQL. Cada función devuelve el usuario completo
// (incluida la contraseña cifrada), o null si no existe.
// Las de perfil (obtenerPerfil, actualizarPerfil, actualizarFoto) son la excepción:
// devuelven solo los campos de CAMPOS_PERFIL.
// Capa: repositorios (repositories).
// Lo usan: services/authService.js, perfilService.js, usuarioService.js, experienciaService.js,
//          amistadService.js y seguimientoService.js.
// Usa: repositories/shared/prisma.js (la conexión con MySQL) y repositories/shared/camposPublicos.js.
//
// Los repositorios solo leen y escriben datos: no comprueban nada. Los datos llegan
// ya validados desde el servicio.
const prisma = require('./shared/prisma');
const { USUARIO_PUBLICO } = require('./shared/camposPublicos');

// Campos del perfil que se pueden mostrar (nunca la contraseña cifrada)
const CAMPOS_PERFIL = { id: true, nombreUsuario: true, email: true, foto: true, ciudad: true };

// Campos del perfil que puede ver otra persona: nunca el email
const CAMPOS_PERFIL_PUBLICO = { ...USUARIO_PUBLICO, ciudad: true };

// Crea un usuario. La contraseña debe llegar ya cifrada.
// Si el email o el nombre ya existen, Prisma lanza un error con código P2002.
async function crear({ nombreUsuario, email, passwordHash }) {
  return prisma.usuario.create({
    data: { nombreUsuario, email, passwordHash },
  });
}

// Busca por email (ya normalizado por el servicio). Lo usa el login.
async function buscarPorEmail(email) {
  return prisma.usuario.findUnique({ where: { email } });
}

// Busca por id. Lo usan los servicios para comprobar que el usuario de la sesión sigue existiendo.
async function buscarPorId(id) {
  return prisma.usuario.findUnique({ where: { id } });
}

// Busca como máximo 20 usuarios cuyo nombre contiene el texto indicado, ordenados por nombre. La
// intercalación utf8mb4_unicode_ci de MySQL no distingue mayúsculas y minúsculas.
// Solo selecciona campos seguros para que la búsqueda nunca devuelva emails.
async function buscarPorNombre(texto, usuarioExcluidoId) {
  return prisma.usuario.findMany({
    where: {
      nombreUsuario: { contains: texto },
      id: { not: usuarioExcluidoId },
    },
    select: CAMPOS_PERFIL_PUBLICO,
    orderBy: { nombreUsuario: 'asc' },
    take: 20,
  });
}

// Devuelve solo los campos seguros de mostrar (nunca la contraseña).
async function obtenerPerfil(id) {
  return prisma.usuario.findUnique({
    where: { id },
    select: CAMPOS_PERFIL,
  });
}

// Devuelve el perfil público de un usuario (sin email) buscándolo por su nombre de usuario,
// o null si no existe.
async function obtenerPerfilPublico(nombreUsuario) {
  return prisma.usuario.findUnique({
    where: { nombreUsuario },
    select: CAMPOS_PERFIL_PUBLICO,
  });
}

// Actualiza nombreUsuario y/o ciudad. Devuelve solo los campos seguros de mostrar.
// Un campo que llega como undefined no se modifica.
async function actualizarPerfil(id, { nombreUsuario, ciudad }) {
  return prisma.usuario.update({
    where: { id },
    data: { nombreUsuario, ciudad },
    select: CAMPOS_PERFIL,
  });
}

// Guarda la URL de la foto de perfil. Devuelve solo los campos seguros de mostrar.
async function actualizarFoto(id, foto) {
  return prisma.usuario.update({
    where: { id },
    data: { foto },
    select: CAMPOS_PERFIL,
  });
}

// CS-64: guarda el hash de la nueva contraseña (nunca la contraseña).
async function actualizarPassword(id, passwordHash) {
  await prisma.usuario.update({ where: { id }, data: { passwordHash } });
}

module.exports = {
  crear,
  buscarPorEmail,
  buscarPorId,
  buscarPorNombre,
  obtenerPerfil,
  obtenerPerfilPublico,
  actualizarPerfil,
  actualizarFoto,
  actualizarPassword,
};
