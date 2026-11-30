const { test, expect } = require('@playwright/test');
const { passwordDemo } = require('./credenciales.cjs');

const baseURL = 'http://localhost:3010';

test('El mapa permite seleccionar y consultar los lugares de un plan', async ({ page }) => {

    test.setTimeout(120000);

    const titulo = 'Mapa interactivo E2E ' + Date.now();

    // Simular un fallo en la descarga del fondo del mapa.
    // Leaflet y sus marcadores siguen siendo reales.

    await page.route(
        'https://tile.openstreetmap.org/**',
        route => route.abort()
    );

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

    // 2. Abrir el formulario de creación

    await page.getByRole('link', {
        name: 'Mis planes',
        exact: true
    }).click();

    await expect(
        page.locator('#opciones-tipo input[value="Cultura"]')
    ).toHaveCount(1);

    await page.getByRole('button', {
        name: 'Nuevo plan',
        exact: true
    }).click();

    await page.locator('#titulo').fill(titulo);

    await page.locator('#opciones-tipo')
        .getByText('Cultura', { exact: true }).click();

    await page.locator('#ciudad').fill('Madrid');

    await page.locator('#descripcion')
        .fill('Plan para comprobar el funcionamiento del mapa.');

    const mapa = page.locator('#mapa-lugares');

    // 3. Sin lugares, el mapa debe estar oculto

    await expect(mapa).toBeHidden();

    // 4. Buscar lugares

    await page.locator('#buscar-lugar').fill('prueba');

    await page.locator('#boton-buscar-lugar').click();

    await expect(mapa).toBeVisible();

    const marcadores = mapa.locator('.leaflet-marker-icon');

    await expect(marcadores).toHaveCount(2);

    const marcadorMuseo = mapa.locator(
        '.leaflet-marker-icon[title="Museo de prueba"]'
    );

    const marcadorParque = mapa.locator(
        '.leaflet-marker-icon[title="Parque de prueba"]'
    );

    await expect(marcadorMuseo).toBeVisible();
    await expect(marcadorParque).toBeVisible();

    // 5. Pulsar sobre el marcador del museo

    await marcadorMuseo.click();

    const fichaSeleccionada = page.locator(
        '#resultados-lugares .ficha-lugar-seleccionada'
    );

    await expect(fichaSeleccionada)
        .toContainText('Museo de prueba');

    // 6. Añadir el museo desde su ficha

    await fichaSeleccionada.getByRole('button', {
        name: 'Añadir Museo de prueba',
        exact: true
    }).click();

    await expect(
        page.locator('#lugares-elegidos .ficha-lugar-nombre')
    ).toHaveText('Museo de prueba');

    // El museo no debe aparecer duplicado en el mapa

    await expect(marcadores).toHaveCount(2);
    await expect(marcadorMuseo).toHaveCount(1);

    // 7. Añadir el parque

    await page.locator('#resultados-lugares')
        .getByRole('button', {
            name: 'Añadir Parque de prueba',
            exact: true
        }).click();

    await expect(
        page.locator('#lugares-elegidos .ficha-lugar-nombre')
    ).toHaveText([
        'Museo de prueba',
        'Parque de prueba'
    ]);

    await expect(marcadores).toHaveCount(2);

    // 8. Publicar el plan

    await page.getByRole('button', {
        name: 'Publicar plan',
        exact: true
    }).click();

    await expect(page.locator('#texto-aviso'))
        .toHaveText('Plan publicado.');

    await page.getByRole('link', {
        name: 'Ver plan',
        exact: true
    }).click();

    // 9. Comprobar el mapa del detalle

    await expect(page.locator('#detalle-titulo'))
        .toHaveText(titulo);

    await expect(mapa).toBeVisible();

    await expect(marcadores).toHaveCount(2);

    // 10. Abrir el nombre de un lugar desde el mapa

    await marcadorParque.click();

    await expect(
        mapa.locator('.leaflet-popup-content')
    ).toHaveText('Parque de prueba');

    // 11. Comprobar el aviso por fallo del fondo

    await expect(mapa.getByRole('status'))
        .toHaveText(
            'No se ha podido cargar el fondo del mapa.'
        );

    // La lista de lugares debe seguir funcionando

    await expect(
        page.locator('#lista-lugares .ficha-lugar-nombre')
    ).toHaveText([
        'Museo de prueba',
        'Parque de prueba'
    ]);

    // 12. Recargar y comprobar que los marcadores persisten

    await page.reload();

    await expect(mapa).toBeVisible();
    await expect(marcadores).toHaveCount(2);

    await marcadorMuseo.click();

    await expect(
        mapa.locator('.leaflet-popup-content')
    ).toHaveText('Museo de prueba');

});