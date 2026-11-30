# language: es

@e2e
Característica: Seguimiento de usuarios

  Como usuario registrado
  Quiero seguir a otros usuarios
  Para consultar las personas que me interesan

  Escenario: Seguir y dejar de seguir a otro usuario
    Dado que Ana abre la página de inicio de sesión
    Cuando introduce sus credenciales correctamente
    Entonces accede a la página de bienvenida
    Dado que Ana visita el perfil de Luis
    Cuando comienza a seguir a Luis
    Entonces Luis aparece en su listado de seguidos
    Y el seguimiento permanece al recargar
    Cuando Ana deja de seguir a Luis
    Entonces Luis desaparece de su listado de seguidos