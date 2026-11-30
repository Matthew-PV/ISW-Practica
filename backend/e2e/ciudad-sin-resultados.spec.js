const { test, expect } = require('@playwright/test');
const { passwordDemo } = require('./credenciales.cjs');

const baseURL = 'http://localhost:3010';

test('Explorar gestiona ciudades sin planes y ciudades inexistentes', async ({ page }) => {

    test.setTimeout(90000);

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

    expect(ciudades.length).toBeGreaterThan(0);

    // 3. Encontrar una ciudad sin planes disponibles

    let ciudadVacia = null;

    for (const ciudad of ciudades) {

        const respuesta = await page.request.get(
            baseURL +
            '/api/experiencias?ciudadId=' +
            ciudad.id +
            '&limite=1'
        );

        expect(respuesta.ok()).toBe(true);

        const datos = await respuesta.json();

        if (datos.experiencias.length === 0) {

            ciudadVacia = ciudad;
            break;

        }

    }

    expect(ciudadVacia).not.toBeNull();

    console.log(
        'Ciudad sin planes encontrada: ' +
        ciudadVacia.nombre
    );

    // 4. Abrir Explorar con esa ciudad seleccionada

    await page.goto(
        baseURL +
        '/paginas/experiencias/explorar.html?ciudad=' +
        ciudadVacia.id
    );

    await expect(page.locator('#titulo-explorar'))
        .toHaveText('Planes en ' + ciudadVacia.nombre);

    await expect(page.locator('#filtro-ciudad'))
        .toHaveValue(String(ciudadVacia.id));

    const tarjetas = page.locator(
        '#resultados .tarjeta-plan'
    );

    const aviso = page.locator('#sin-resultados');

    // 5. Comprobar el mensaje de ciudad sin planes

    await expect(aviso).toBeVisible();

    await expect(aviso).toContainText(
        'Todavía no hay planes en ' +
        ciudadVacia.nombre +
        '.'
    );

    await expect(tarjetas).toHaveCount(0);

    await expect(page.locator('#total-planes'))
        .toHaveText('0 planes');

    await expect(page.locator('#error-planes'))
        .toBeHidden();

    // 6. Limpiar el filtro

    await page.locator('#limpiar-filtros').click();

    await expect(page.locator('#titulo-explorar'))
        .toHaveText('Explorar');

    await expect(page.locator('#filtro-ciudad'))
        .toHaveValue('');

    await expect(tarjetas.first()).toBeVisible();

    await expect(aviso).toBeHidden();

    // 7. Obtener un identificador inexistente

    const idInexistente = Math.max(
        ...ciudades.map(ciudad => ciudad.id)
    ) + 1;

    // 8. Intentar acceder a una ciudad inexistente

    await page.goto(
        baseURL +
        '/paginas/experiencias/explorar.html?ciudad=' +
        idInexistente
    );

    // 9. Comprobar que se muestra el aviso correcto

    await expect(aviso).toBeVisible();

    await expect(aviso).toContainText(
        'Esa ciudad no está en el catálogo de PlanB.'
    );

    await expect(tarjetas).toHaveCount(0);

    await expect(page.locator('#total-planes'))
        .toHaveText('0 planes');

    await expect(page.locator('#limpiar-filtros'))
        .toBeVisible();

    // 10. Comprobar que el usuario puede recuperarse

    await page.locator('#limpiar-filtros').click();

    await expect(page.locator('#titulo-explorar'))
        .toHaveText('Explorar');

    await expect(tarjetas.first()).toBeVisible();

    await expect(aviso).toBeHidden();

    await expect(page.locator('#error-planes'))
        .toBeHidden();

    expect(
        new URL(page.url()).searchParams.has('ciudad')
    ).toBe(false);

});