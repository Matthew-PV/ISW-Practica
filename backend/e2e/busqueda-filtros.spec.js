const { test, expect } = require('@playwright/test');
const { passwordDemo } = require('./credenciales.cjs');

const baseURL = 'http://localhost:3010';

test('La búsqueda combina correctamente los filtros de planes', async ({ page, playwright }) => {

    test.setTimeout(120000);

    const prefijo = 'FiltrosE2E' + Date.now();

    // 1. Crear una sesión independiente para Luis,
    // que será el autor de los planes de prueba.

    const autor = await playwright.request.newContext({
        baseURL
    });

    try {

        const login = await autor.post('/api/auth/login', {
            data: {
                email: 'demo_luis@planb.local',
                password: passwordDemo
            }
        });

        expect(login.ok()).toBe(true);

        // 2. Obtener las ciudades

        const respuestaCiudades = await autor.get(
            '/api/ciudades'
        );

        expect(respuestaCiudades.ok()).toBe(true);

        const ciudades = await respuestaCiudades.json();

        const madrid = ciudades.find(
            ciudad => ciudad.nombre === 'Madrid'
        );

        const lisboa = ciudades.find(
            ciudad => ciudad.nombre === 'Lisbon'
        );

        expect(madrid).toBeDefined();
        expect(lisboa).toBeDefined();

        // 3. Preparar los cinco planes

        const planes = [
            {
                titulo: prefijo + ' A',
                ciudadId: madrid.id,
                tipo: 'Cultura',
                tarifa: 20,
                duracionMinutos: 120
            },
            {
                titulo: prefijo + ' B',
                ciudadId: madrid.id,
                tipo: 'Cultura',
                tarifa: 50,
                duracionMinutos: 120
            },
            {
                titulo: prefijo + ' C',
                ciudadId: madrid.id,
                tipo: 'Cultura',
                tarifa: 20,
                duracionMinutos: 240
            },
            {
                titulo: prefijo + ' D',
                ciudadId: madrid.id,
                tipo: 'Gastronomía',
                tarifa: 20,
                duracionMinutos: 120
            },
            {
                titulo: prefijo + ' E',
                ciudadId: lisboa.id,
                tipo: 'Cultura',
                tarifa: 20,
                duracionMinutos: 120
            }
        ];

        for (const plan of planes) {

            const respuesta = await autor.post(
                '/api/experiencias',
                {
                    data: {
                        ...plan,
                        descripcion: 'Plan para comprobar filtros.',
                        visibilidad: 'PUBLICA'
                    }
                }
            );

            expect(respuesta.status()).toBe(201);

        }

        // 4. Ana inicia sesión en el navegador

        await page.goto(
            baseURL + '/paginas/acceso/iniciar-sesion.html'
        );

        await page.getByLabel('Email')
            .fill('demo_ana@planb.local');

        await page.getByLabel('Contraseña', { exact: true })
            .fill(passwordDemo);

        await page.getByRole('button', {
            name: 'Entrar',
            exact: true
        }).click();

        await expect(page.locator('#nombre-usuario'))
            .toHaveText('demo_ana');

        // 5. Buscar exclusivamente nuestros planes

        await page.goto(
            baseURL +
            '/paginas/experiencias/explorar.html?q=' +
            prefijo
        );

        const tarjetas = page.locator(
            '#resultados .tarjeta-plan'
        );

        await expect(tarjetas).toHaveCount(5);

        // 6. Filtrar por Madrid

        await page.locator('#filtro-ciudad')
            .selectOption(String(madrid.id));

        await expect(tarjetas).toHaveCount(4);

        // 7. Filtrar por Cultura

        await page.locator('#filtros')
            .getByRole('button', {
                name: 'Cultura',
                exact: true
            }).click();

        await expect(tarjetas).toHaveCount(3);

        // 8. Aplicar presupuesto máximo

        await page.locator('#filtro-tarifa').fill('20');

        await page.locator('#filtro-tarifa').press('Tab');

        await expect(tarjetas).toHaveCount(2);

        // 9. Aplicar duración máxima

        await page.locator('#filtro-duracion').fill('120');

        await page.locator('#filtro-duracion').press('Tab');

        await expect(tarjetas).toHaveCount(1);

        await expect(tarjetas.locator('h3'))
            .toHaveText(prefijo + ' A');

        await expect(page.locator('#total-planes'))
            .toHaveText('1 plan');

        // 10. Comprobar que los filtros están en la URL

        const parametros = new URL(page.url()).searchParams;

        expect(parametros.get('ciudad'))
            .toBe(String(madrid.id));

        expect(parametros.get('categoria'))
            .toBe('Cultura');

        expect(parametros.get('tarifa')).toBe('20');
        expect(parametros.get('duracion')).toBe('120');

        // 11. Recargar y comprobar que se conservan

        await page.reload();

        await expect(tarjetas).toHaveCount(1);

        await expect(tarjetas.locator('h3'))
            .toHaveText(prefijo + ' A');

        await expect(page.locator('#filtro-ciudad'))
            .toHaveValue(String(madrid.id));

        await expect(page.locator('#filtro-tarifa'))
            .toHaveValue('20');

        await expect(page.locator('#filtro-duracion'))
            .toHaveValue('120');

        await expect(
            page.locator('#filtros button[data-categoria="Cultura"]')
        ).toHaveAttribute('aria-pressed', 'true');

        // 12. Buscar con un presupuesto insuficiente

        await page.locator('#filtro-tarifa').fill('5');

        await page.locator('#filtro-tarifa').press('Tab');

        await expect(tarjetas).toHaveCount(0);

        await expect(page.locator('#sin-resultados'))
            .toBeVisible();

        await expect(page.locator('#sin-resultados'))
            .toContainText('No hay planes con estos filtros.');

        // 13. Limpiar todos los filtros

        await page.locator('#limpiar-filtros').click();

        await expect(tarjetas).toHaveCount(5);

        await expect(page.locator('#filtro-ciudad'))
            .toHaveValue('');

        await expect(page.locator('#filtro-tarifa'))
            .toHaveValue('');

        await expect(page.locator('#filtro-duracion'))
            .toHaveValue('');

    } finally {

        await autor.dispose();

    }

});