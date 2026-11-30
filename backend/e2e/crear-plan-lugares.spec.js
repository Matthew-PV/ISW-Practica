const { test, expect } = require('@playwright/test');
const { passwordDemo } = require('./credenciales.cjs');

test('Un usuario puede crear un plan con lugares y notas', async ({ page }) => {

    test.setTimeout(90000);

    const titulo = 'Plan con lugares E2E ' + Date.now();
    const notaMuseo = 'Visitar el museo por la mañana.';
    const notaParque = 'Pasear después de comer.';

    // 1. Iniciar sesión

    await page.goto(
        'http://localhost:3010/paginas/acceso/iniciar-sesion.html'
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

    // 2. Crear un nuevo plan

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
        .fill('Recorrido cultural por Madrid con dos lugares.');

    await page.locator('#duracion-minutos').fill('180');

    await page.locator('#tarifa').fill('15');

    // 3. Buscar lugares

    await page.locator('#buscar-lugar').fill('prueba');

    await page.locator('#boton-buscar-lugar').click();

    const resultados = page.locator('#resultados-lugares');

    await expect(resultados.locator('.ficha-lugar-nombre'))
        .toHaveText([
            'Museo de prueba',
            'Parque de prueba'
        ]);

    // 4. Añadir el museo

    await resultados.getByRole('button', {
        name: 'Añadir Museo de prueba',
        exact: true
    }).click();

    await expect(resultados.getByRole('button', {
        name: 'Añadido Museo de prueba',
        exact: true
    })).toBeDisabled();

    // 5. Añadir el parque

    await resultados.getByRole('button', {
        name: 'Añadir Parque de prueba',
        exact: true
    }).click();

    const elegidos = page.locator('#lugares-elegidos');

    await expect(elegidos.locator('.ficha-lugar-nombre'))
        .toHaveText([
            'Museo de prueba',
            'Parque de prueba'
        ]);

    // 6. Añadir notas

    await page.getByLabel('Nota sobre Museo de prueba', {
        exact: true
    }).fill(notaMuseo);

    await page.getByLabel('Nota sobre Parque de prueba', {
        exact: true
    }).fill(notaParque);

    // 7. Publicar el plan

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

    // 8. Comprobar los lugares guardados

    await expect(page.locator('#detalle-titulo'))
        .toHaveText(titulo);

    await expect(page.locator('#seccion-lugares'))
        .toBeVisible();

    const lista = page.locator('#lista-lugares');

    await expect(lista.locator('.ficha-lugar-nombre'))
        .toHaveText([
            'Museo de prueba',
            'Parque de prueba'
        ]);

    await expect(lista.locator('.ficha-lugar-nota'))
        .toHaveText([
            notaMuseo,
            notaParque
        ]);

    // 9. Recargar y comprobar la persistencia

    await page.reload();

    await expect(lista.locator('.ficha-lugar-nombre'))
        .toHaveText([
            'Museo de prueba',
            'Parque de prueba'
        ]);

    await expect(lista.locator('.ficha-lugar-nota'))
        .toHaveText([
            notaMuseo,
            notaParque
        ]);

});