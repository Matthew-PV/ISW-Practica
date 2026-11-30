# Borrar un plan borra también sus valoraciones

**Fecha:** 2026-11-30 · **Historia:** CS-77 · **Decidió:** Joaquín, a propuesta de Claude

- **Contexto:** CS-77 permite al autor borrar un plan propio. `Valoracion.experiencia` está en `onDelete: Restrict`, así que MySQL impide borrar un plan con valoraciones; los lugares y los momentos ya se borran en cascada.
- **Decisión:** `experienciaRepository.borrar` borra en una transacción las valoraciones del plan y el plan (que arrastra sus lugares y momentos). Las valoraciones de un plan que ya no existe no se pueden ver ni usar, y quien las escribió conserva todo lo demás. Sin migración: `schema.prisma` no cambia.
- **Alternativas:** cambiar `Valoracion.experiencia` a `onDelete: Cascade` con una migración (más corto, pero toca la base online compartida y deja de proteger otros borrados accidentales); ocultar el plan sin borrarlo (no es lo que pide el criterio y deja datos huérfanos).
- **Consecuencias:** el borrado no se puede deshacer; el diálogo de confirmación lo avisa. Las valoraciones se pierden con el plan. Si alguien borra planes sin pasar por el repositorio, `Restrict` sigue protegiéndolas.
