# Retirada de «Útil» y «Reportar» y alcance de CS-77

**Fecha:** 2026-12-01 · **Historia:** CS-77 · **Decidió:** Joaquín (acordado el 2026-11-30), a propuesta de Claude

- **Contexto:** los comentarios de una valoración mostraban los botones «Útil» y «Reportar», que no guardaban nada. Las historias que los pedían (CS-02 y CS-04) no estaban implementadas y el resto del plan de entrega necesitaba cerrar la gestión de lo propio.
- **Decisión:** se retiran los dos botones (commit `c94a4cc`). CS-77 cubre borrar un plan propio (con sus valoraciones, ver [la decisión](2026-11-30-borrar-plan-con-sus-valoraciones.md)), borrar mi valoración, quitar a un seguidor y la página de notificaciones con la campana. Borrar la cuenta queda fuera de alcance.
- **Alternativas:** implementar «Útil» y «Reportar» (requiere moderación y datos nuevos, fuera del tiempo disponible); dejarlos inertes, descartado porque engañan a quien los usa.
- **Consecuencias:** la interfaz no ofrece moderación ni votos de utilidad; CS-02 y CS-04 siguen sin implementar.
