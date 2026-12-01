# language: es
@bdd
Característica: Gestión de mis contenidos y notificaciones
  Como usuaria de PlanB
  Quiero borrar mis planes y valoraciones, quitar seguidores y ver mis solicitudes en un solo sitio
  Para controlar lo que publico y no perderme ninguna solicitud de amistad

  @CS-77
  Escenario: Borrar un plan propio
    Dado que Ana y Beatriz han iniciado sesión para CS-77
    Y que Ana tiene un plan que Beatriz ha valorado para CS-77
    Cuando Ana borra su plan para CS-77
    Entonces la respuesta de CS-77 es 204
    Y el plan y sus valoraciones ya no existen en MySQL para CS-77
    Y el plan no aparece en la lista de planes de Ana para CS-77
    Y el enlace del plan responde 404 "Contenido no disponible" para CS-77

  @CS-77
  Escenario: No se puede borrar el plan de otra persona
    Dado que Ana y Beatriz han iniciado sesión para CS-77
    Y que Ana tiene un plan que Beatriz ha valorado para CS-77
    Cuando Beatriz intenta borrar el plan de Ana para CS-77
    Entonces la respuesta de CS-77 es 403
    Y el plan y sus valoraciones siguen existiendo en MySQL para CS-77

  @CS-77
  Escenario: Borrar mi valoración
    Dado que Ana y Beatriz han iniciado sesión para CS-77
    Y que Ana tiene un plan que Beatriz ha valorado para CS-77
    Cuando Beatriz borra su valoración para CS-77
    Entonces la respuesta de CS-77 es 204
    Y el plan tiene 0 valoraciones y Beatriz ya no ve la suya para CS-77
    Y Beatriz puede volver a valorar el plan para CS-77

  @CS-77
  Escenario: No se puede borrar una valoración que no existe
    Dado que Ana y Beatriz han iniciado sesión para CS-77
    Y que Ana tiene un plan que Beatriz ha valorado para CS-77
    Cuando Ana intenta borrar su valoración para CS-77
    Entonces la respuesta de CS-77 es 404

  @CS-77
  Escenario: Quitar a un seguidor
    Dado que Ana y Beatriz han iniciado sesión para CS-77
    Y que Beatriz sigue a Ana para CS-77
    Cuando Ana quita a Beatriz de sus seguidores para CS-77
    Entonces la respuesta de CS-77 es 204
    Y Ana tiene 0 seguidores y Beatriz ya no ve a Ana entre sus seguidos para CS-77

  @CS-77
  Escenario: No se puede quitar a quien no me sigue
    Dado que Ana y Beatriz han iniciado sesión para CS-77
    Cuando Ana quita a Beatriz de sus seguidores para CS-77
    Entonces la respuesta de CS-77 es 404

  @CS-77
  Escenario: Las notificaciones son las solicitudes pendientes y desaparecen al responderlas
    Dado que Ana y Beatriz han iniciado sesión para CS-77
    Y que Beatriz ha enviado una solicitud de amistad a Ana para CS-77
    Entonces Ana tiene 1 solicitudes pendientes para CS-77
    Cuando Ana acepta la solicitud de Beatriz para CS-77
    Entonces la respuesta de CS-77 es 200
    Y Ana tiene 0 solicitudes pendientes para CS-77

  @CS-77
  Escenario: Una solicitud rechazada también desaparece de las notificaciones
    Dado que Ana y Beatriz han iniciado sesión para CS-77
    Y que Beatriz ha enviado una solicitud de amistad a Ana para CS-77
    Cuando Ana rechaza la solicitud de Beatriz para CS-77
    Entonces Ana tiene 0 solicitudes pendientes para CS-77
