# Varios momentos adecuados por plan

**Fecha:** 2026-11-30 · **Historia:** CS-56 (y CS-10 para la búsqueda) · **Decidió:** Joaquín de Vicente, a propuesta de Claude

- **Contexto:** con el rediseño de Explorar, Joaquín pidió que el filtro «Momento adecuado» admita varios valores a la vez y que un plan pueda guardar varios momentos (por ejemplo, «Atardecer» y «Verano»). Hasta ahora cada experiencia tenía una sola columna `momentoAdecuado`.
- **Decisión:** los momentos se guardan en una tabla aparte, `MomentoExperiencia` (`experienciaId`, `momento`), con una fila por momento y sin repetir la pareja. Se borran al borrar la experiencia. En la API, `momentoAdecuado` se sustituye por `momentos: string[]` en las respuestas, al crear y al editar; `[]` significa «Sin indicar» y, al editar, la lista enviada sustituye a la anterior. La búsqueda acepta `momento` repetido y `modoMomento=alguno|todos` (por defecto `alguno`): «alguno» encuentra los planes con cualquiera de los momentos marcados y «todos», los que los tienen todos.
- **Alternativas:** una columna JSON (filtrar exige funciones JSON de MySQL, que Prisma soporta mal); un texto separado por comas (filtrar con `LIKE` es frágil); conservar el nombre `momentoAdecuado` para una lista (engaña al leerlo).
- **Consecuencias:** migración `20261130120000_cs56_varios_momentos`, que copia el momento existente de cada experiencia a la tabla nueva antes de borrar la columna; no se deshace sin otra migración. El frontend que lee o envía `momentoAdecuado` (formulario de Mis planes, detalle y Explorar) tiene que pasar a `momentos`.
