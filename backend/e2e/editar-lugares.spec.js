const { test, expect } = require('@playwright/test');
const { passwordDemo } = require('./credenciales.cjs');
const catalogo = require('../data/lugares-madrid.json');

const baseURL = 'http://localhost:3010';

test('Un usuario puede editar, reordenar y eliminar lugares de un plan', async ({ page }) => {

    test.setTimeout(90000);

    const titulo = 'Editar lugares E2E ' + Date.now();
    const notaNueva = 'Nuevo punto de encuentro.';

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

    // 2. Obtener la ciudad de Madrid

    const respuestaCiudades = await page.request.get(
        baseURL + '/api/ciudades'
    );

    expect(respuestaCiudades.ok()).toBe(true);

    const ciudades = await respuestaCiudades.json();

    const madrid = ciudades.find(
        ciudad => ciudad.nombre === 'Madrid'
    );

    expect(madrid).toBeDefined();

    // 3. Preparar los lugares originales

    const ids = [
        'demo-plaza-mayor',
        'demo-puerta-del-sol',
        'demo-museo-prado'
    ];

    const lugares = ids.map(id => {

        const lugar = catalogo.lugares.find(
            elemento => elemento.proveedorId === id
        );

        expect(lugar).toBeDefined();

        return {
            ...lugar,
            nota: 'Nota original de ' + lugar.nombre
        };

    });

    // 4. Crear un plan mediante la API

    const respuestaCreacion = await page.request.post(
        baseURL + '/api/experiencias',
        {
            data: {
                titulo,
                descripcion: 'Plan cultural con tres lugares.',
                ciudadId: madrid.id,
                tipo: 'Cultura',
                duracionMinutos: 180,
                tarifa: 15,
                visibilidad: 'PUBLICA',
                lugares
            }
        }
    );

    expect(respuestaCreacion.status()).toBe(201);

    const plan = await respuestaCreacion.json();

    // 5. Abrir el detalle

    await page.goto(
        baseURL +
        '/paginas/experiencias/experiencia.html?id=' +
        plan.id
    );

    await expect(page.locator('#detalle-titulo'))
        .toHaveText(titulo);

    await expect(
        page.locator('#lista-lugares .ficha-lugar-nombre')
    ).toHaveText([
        'Plaza Mayor',
        'Puerta del Sol',
        'Museo del Prado'
    ]);

    // 6. Entrar en el formulario de edición

    await page.locator('#boton-editar').click();

    await expect(page.locator('#dialogo-experiencia'))
        .toBeVisible();

    const elegidos = page.locator('#lugares-elegidos');

    await expect(elegidos.locator('.ficha-lugar-nombre'))
        .toHaveText([
            'Plaza Mayor',
            'Puerta del Sol',
            'Museo del Prado'
        ]);

    await expect(page.getByLabel('Nota sobre Plaza Mayor', {
        exact: true
    })).toHaveValue('Nota original de Plaza Mayor');

    // 7. Cambiar el orden

    await elegidos.getByRole('button', {
        name: 'Subir Puerta del Sol',
        exact: true
    }).click();

    await expect(elegidos.locator('.ficha-lugar-nombre'))
        .toHaveText([
            'Puerta del Sol',
            'Plaza Mayor',
            'Museo del Prado'
        ]);

    // 8. Modificar una nota

    await page.getByLabel('Nota sobre Puerta del Sol', {
        exact: true
    }).fill(notaNueva);

    // 9. Eliminar el museo

    await elegidos.getByRole('button', {
        name: 'Quitar Museo del Prado',
        exact: true
    }).click();

    await expect(elegidos.locator('.ficha-lugar-nombre'))
        .toHaveText([
            'Puerta del Sol',
            'Plaza Mayor'
        ]);

    // 10. Guardar los cambios

    await page.getByRole('button', {
        name: 'Guardar cambios',
        exact: true
    }).click();

    await expect(page).toHaveURL(
        /\/paginas\/experiencias\/experiencia\.html/
    );

    const lista = page.locator('#lista-lugares');

    await expect(lista.locator('.ficha-lugar-nombre'))
        .toHaveText([
            'Puerta del Sol',
            'Plaza Mayor'
        ]);

    await expect(lista.locator('.ficha-lugar-nota'))
        .toHaveText([
            notaNueva,
            'Nota original de Plaza Mayor'
        ]);

    // 11. Comprobar la persistencia

    await page.reload();

    await expect(lista.locator('.ficha-lugar-nombre'))
        .toHaveText([
            'Puerta del Sol',
            'Plaza Mayor'
        ]);

    await expect(lista.locator('.ficha-lugar-nota'))
        .toHaveText([
            notaNueva,
            'Nota original de Plaza Mayor'
        ]);

    // 12. Verificar los datos guardados mediante la API

    const respuestaFinal = await page.request.get(
        baseURL + '/api/experiencias/' + plan.id
    );

    expect(respuestaFinal.ok()).toBe(true);

    const actualizado = await respuestaFinal.json();

    expect(actualizado.lugares.map(
        lugar => lugar.proveedorId
    )).toEqual([
        'demo-puerta-del-sol',
        'demo-plaza-mayor'
    ]);

    expect(actualizado.lugares[0].nota)
        .toBe(notaNueva);

});