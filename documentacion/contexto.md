# Contexto — PlanB

> Qué es PlanB, para quién, qué incluye y qué no, y con qué restricciones se construye. Detalle técnico en [arquitectura](arquitectura.md); requisitos en [requisitos](requisitos.md).

## Qué es

PlanB es una aplicación web, pensada para escritorio, para compartir y descubrir **experiencias**: planes completos por una ciudad (lugares, actividades, presupuesto y duración) creados por otras personas, en lugar de reseñas de sitios sueltos. Es la práctica de la asignatura Ingeniería del Software y la desarrolla un equipo de estudiantes con agentes de IA como apoyo ([metodología](metodologia.md)).

## Para quién

* **Viajero o visitante**: busca un plan hecho para una ciudad, lo filtra por presupuesto, duración o momento del día y lo valora.
* **Autor**: crea y edita sus experiencias, las deja privadas, solo para amigos o públicas, y ve qué valoración reciben.
* **Persona de su círculo**: se hace amiga o seguidora de otras personas y ve lo que comparten.

## Qué incluye

* Cuenta: registro con protección contra bots, inicio y cierre de sesión, recuperación de contraseña y perfil con foto.
* Experiencias: creación, edición, categoría, duración, tarifa, momento recomendado, lugares con mapa y tres niveles de visibilidad.
* Descubrimiento: inicio, búsqueda con filtros combinables, orden, paginación, páginas de ciudad y de perfil.
* Social: valoraciones con comentario, amistades, seguimientos, notificaciones y enlaces para compartir.

La lista de historias, con su estado, está en el libro ([guía](historias/libro-de-historias.md)); los requisitos agrupados, en [requisitos](requisitos.md).

## Qué no incluye

* Aplicación móvil: la interfaz es solo de escritorio.
* Lo que figura como pendiente en el backlog del libro (comentarios y «útil» en valoraciones, reportes y moderación, avisos por dispositivo, recomendaciones personalizadas, guardados e itinerarios).
* Pagos, reservas o contenido de comercios.

## Restricciones

* **Alcance académico**: plazos de entrega por fases y evaluación por criterios; manda lo que se puede demostrar con pruebas.
* **Tecnología**: Node.js 22+, Express, Prisma y MySQL; HTML, CSS y JavaScript con Bootstrap en el frontend. Sin frameworks de frontend ([arquitectura](arquitectura.md#3-herramientas)).
* **Datos**: una única base online compartida para desarrollo y MySQL en Docker para las pruebas; ningún secreto en el repositorio ([estándares](estandares.md#datos-y-base-de-datos)).
* **Equipo**: estudiantes con distinto nivel; cada cambio lo debe poder explicar quien lo entrega.
* **Servicios externos**: Cloudflare Turnstile, Cloudinary, Nominatim y correo SMTP, todos sustituibles en pruebas.

## Términos del dominio

* **Experiencia**: un plan completo por una ciudad, con lugares, duración, tarifa y momentos recomendados.
* **Visibilidad**: privada (solo su autor), amigos (autor y amistades aceptadas) o pública. Seguir a alguien no da acceso a lo que no es público.
* **Amistad**: relación en los dos sentidos que el destinatario debe aceptar.
* **Seguimiento**: relación en un solo sentido, sin aceptación.
* **Valoración**: puntuación y comentario opcional de una persona sobre una experiencia que puede ver; una por persona y experiencia.
* **Ciudad**: catálogo de las experiencias; es distinta de la ciudad en texto libre del perfil.

## Cómo se trabaja

Una historia guía cada cambio: sus criterios se convierten en pruebas (TDD), el commit con título `CS-XX: resultado` es el registro y las decisiones con alternativas razonables quedan en [decisiones](decisiones/). Las normas completas están en [estándares](estandares.md).

## Dónde seguir

* Ver cómo es: [pantallas](frontend.md) y [arte](arte.md).
* Ver cómo funciona: [flujos](flujos.md), [API](api.md) y [clases](clases.md).
* Ver cómo se comprueba: [aceptación](aceptacion/README.md).
* Glosario y material de apoyo: [anexo](anexo/glosario.md).
