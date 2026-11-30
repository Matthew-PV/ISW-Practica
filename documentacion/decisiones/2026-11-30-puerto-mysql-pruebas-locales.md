# Puerto configurable para el MySQL de pruebas locales

**Fecha:** 2026-11-30 ? **Historia:** sin historia ? **Decidi?:** propuesta de Codex para revisi?n del equipo

- **Contexto:** MySQL de Windows puede ocupar el puerto 3306 y evitar que arranque el contenedor de pruebas. Los escenarios BDD fijaban ese puerto en los pasos.
- **Decisi?n:** Mantener 3306 como puerto predeterminado y permitir cambiarlo mediante `PLANB_TEST_MYSQL_PORT`. Compose, Cucumber y Jest con MySQL usan esa opci?n. La configuraci?n de pruebas fija el servidor en el equipo local y el nombre de base en `planb`.
- **Alternativas:** Cambiar el puerto predeterminado obliga al equipo a reconfigurar instalaciones v?lidas. Parar el servicio local puede interrumpir otros proyectos.
- **Consecuencias:** Cada integrante con un conflicto puede guardar el puerto alternativo en su configuraci?n local. El contenedor E2E mantiene su base y puerto propios.
