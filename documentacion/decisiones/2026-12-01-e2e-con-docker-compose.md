# Base de las pruebas E2E en docker-compose.yml (puerto 3309)

**Fecha:** 2026-12-01 · **Historia:** sin historia · **Decidió:** Joaquín, a propuesta de Claude

- **Contexto:** la base de las pruebas E2E se creaba a mano con `docker run` y un fichero `.env` local, y cada integrante debía reproducirla.
- **Decisión:** `docker-compose.yml` define el servicio `db-e2e` (contenedor `planb-mysql-e2e`, puerto 3309, base `planb_e2e`, volumen propio) junto a las otras bases locales. `backend/.env.e2e` se versiona, igual que `.env.test` y `.env.demo`: solo contiene valores de una base local (contraseña de compose, secreto de sesión de prueba y la contraseña pública de las cuentas demo) y su cabecera prohíbe apuntar a la base online. El servidor de las pruebas usa el puerto 3010.
- **Alternativas:** mantener el `docker run` documentado, descartado por la deriva de contraseñas entre contenedores; reutilizar la base `planb` de BDD, descartado porque las dos baterías chocarían al compartir datos.
- **Consecuencias:** `docker compose up -d` levanta todas las bases; `npm run test:e2e` y `npm run test:bdd:e2e` usan `.env.e2e`. Un contenedor E2E creado a mano antes choca de nombre y hay que borrarlo. Relacionada con [Pruebas E2E con Playwright](2026-11-26-pruebas-e2e-playwright.md).
