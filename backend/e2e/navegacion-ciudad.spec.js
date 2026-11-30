const { test, expect } = require('@playwright/test');
const { passwordDemo } = require('./credenciales.cjs');

const baseURL = 'http://localhost:3010';

test('La ciudad de un plan permite descubrir otros planes de esa ciudad', async ({ page }) => {

    test.setTimeout(90000);

    const prefijo = 'Ciudad E2E ' + Date.now();

    const tituloMadrid1 = prefijo + ' Madrid 1';
    const tituloMadrid2 = prefijo + ' Madrid 2';
    const tituloLisboa = prefijo + ' Lisboa';

    // 1. Iniciar sesión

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

    // 2. Obtener las ciudades del catálogo

    const respuestaCiudades = await page.request.get(
        baseURL + '/api/ciudades'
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

    // 3. Función para preparar planes de prueba

    async function crearPlan(titulo, ciudadId) {

        const respuesta = await page.request.post(
            baseURL + '/api/experiencias',
            {
                data: {
                    titulo,
                    descripcion: 'Plan para probar la navegación por ciudades.',
                    ciudadId,
                    tipo: 'Cultura',
                    duracionMinutos: 120,
                    tarifa: 20,
                    visibilidad: 'PUBLICA'
                }
            }
        );

        expect(respuesta.status()).toBe(201);

        return await respuesta.json();

    }

    // 4. Crear dos planes de Madrid y uno de Lisboa

    const planMadrid1 = await crearPlan(
        tituloMadrid1,
        madrid.id
    );

    await crearPlan(
        tituloMadrid2,
        madrid.id
    );

    await crearPlan(
        tituloLisboa,
        lisboa.id
    );

    // 5. Abrir el detalle del primer plan

    await page.goto(
        baseURL +
        '/paginas/experiencias/experiencia.html?id=' +
        planMadrid1.id
    );

    await expect(page.locator('#detalle-titulo'))
        .toHaveText(tituloMadrid1);

    // 6. Comprobar el enlace de la ciudad

    const enlaceCiudad = page.locator('#detalle-ciudad')
        .getByRole('link', {
            name: 'Madrid',
            exact: true
        });

    await expect(enlaceCiudad).toBeVisible();

    await expect(enlaceCiudad).toHaveAttribute(
        'href',
        '/paginas/experiencias/explorar.html?ciudad=' +
        madrid.id
    );

    // 7. Pulsar sobre Madrid

    await enlaceCiudad.click();

    await expect(page).toHaveURL(
        /\/paginas\/experiencias\/explorar\.html/
    );

    await expect(page.locator('#titulo-explorar'))
        .toHaveText('Planes en Madrid');

    await expect(page.locator('#filtro-ciudad'))
        .toHaveValue(String(madrid.id));

    // 8. Comprobar los planes encontrados

    const tarjetas = page.locator(
        '#resultados .tarjeta-plan'
    );

    await expect(tarjetas.filter({
        hasText: tituloMadrid1
    })).toBeVisible();

    await expect(tarjetas.filter({
        hasText: tituloMadrid2
    })).toBeVisible();

    await expect(tarjetas.filter({
        hasText: tituloLisboa
    })).toHaveCount(0);

    // 9. Verificar que todas las tarjetas son de Madrid

    const subtitulos = await tarjetas
        .locator('.card-subtitle')
        .allTextContents();

    expect(subtitulos.length).toBeGreaterThanOrEqual(2);

    for (const subtitulo of subtitulos) {

        expect(subtitulo.split(' · ')[0])
            .toBe('Madrid');

    }

    // 10. Comprobar que el filtro persiste al recargar

    await page.reload();

    await expect(page.locator('#titulo-explorar'))
        .toHaveText('Planes en Madrid');

    await expect(page.locator('#filtro-ciudad'))
        .toHaveValue(String(madrid.id));

    await expect(tarjetas.filter({
        hasText: tituloMadrid2
    })).toBeVisible();

    // 11. Limpiar el filtro de ciudad

    await page.locator('#limpiar-filtros').click();

    await expect(page.locator('#titulo-explorar'))
        .toHaveText('Explorar');

    await expect(page.locator('#filtro-ciudad'))
        .toHaveValue('');

    // Ahora también debe aparecer el plan de Lisboa

    await expect(tarjetas.filter({
        hasText: tituloLisboa
    })).toBeVisible();

    expect(
        new URL(page.url()).searchParams.has('ciudad')
    ).toBe(false);

});