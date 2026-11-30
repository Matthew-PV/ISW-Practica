const { test, expect } = require('@playwright/test');
const { passwordDemo } = require('./credenciales.cjs');

const baseURL = 'http://localhost:3010';

test('Cerrar sesión impide acceder a contenido protegido', async ({ page }) => {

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

    // 2. Comprobar que existe una sesión válida

    const sesionInicial = await page.request.get(
        baseURL + '/api/auth/yo'
    );

    expect(sesionInicial.status()).toBe(200);

    // 3. Acceder al perfil propio

    await page.goto(
        baseURL + '/paginas/cuenta/perfil.html'
    );

    await expect(page.locator('#nombre-perfil'))
        .toHaveText('demo_ana');

    const perfilInicial = await page.request.get(
        baseURL + '/api/perfil'
    );

    expect(perfilInicial.status()).toBe(200);

    // 4. Abrir el menú de cuenta

    await page.locator('details.menu-cuenta summary')
        .click();

    const botonCerrarSesion = page.getByRole('button', {
        name: 'Cerrar sesión',
        exact: true
    });

    await expect(botonCerrarSesion).toBeVisible();

    // 5. Cerrar sesión

    const [respuestaLogout] = await Promise.all([

        page.waitForResponse(respuesta =>
            new URL(respuesta.url()).pathname === '/api/auth/logout'
            && respuesta.request().method() === 'POST'
        ),

        botonCerrarSesion.click()

    ]);

    expect(respuestaLogout.status()).toBe(204);

    // 6. Comprobar que vuelve al inicio de sesión

    await expect(page).toHaveURL(
        /\/paginas\/acceso\/iniciar-sesion\.html/
    );

    // 7. Comprobar que la sesión ya no es válida

    const sesionCerrada = await page.request.get(
        baseURL + '/api/auth/yo'
    );

    expect(sesionCerrada.status()).toBe(401);

    expect(await sesionCerrada.json()).toEqual({
        error: 'No hay sesión iniciada'
    });

    // 8. Intentar consultar datos privados mediante la API

    const perfilProtegido = await page.request.get(
        baseURL + '/api/perfil'
    );

    expect(perfilProtegido.status()).toBe(401);

    const planesProtegidos = await page.request.get(
        baseURL + '/api/experiencias'
    );

    expect(planesProtegidos.status()).toBe(401);

    // 9. Intentar acceder directamente al perfil

    await page.goto(
        baseURL + '/paginas/cuenta/perfil.html'
    );

    await expect(page).toHaveURL(
        /\/paginas\/acceso\/iniciar-sesion\.html/
    );

    await expect(page.locator('#nombre-perfil'))
        .toHaveCount(0);

    // 10. Intentar acceder directamente a la bienvenida

    await page.goto(
        baseURL + '/paginas/cuenta/bienvenida.html'
    );

    await expect(page).toHaveURL(
        /\/paginas\/acceso\/iniciar-sesion\.html/
    );

    // 11. Volver a iniciar sesión

    await page.getByLabel('Email')
        .fill('demo_ana@planb.local');

    await page.getByLabel('Contraseña', { exact: true })
        .fill(passwordDemo);

    await page.getByRole('button', {
        name: 'Entrar',
        exact: true
    }).click();

    await expect(page).toHaveURL(
        /\/paginas\/cuenta\/bienvenida\.html/
    );

    await expect(page.locator('#nombre-usuario'))
        .toHaveText('demo_ana');

    // 12. Comprobar que se recupera el acceso

    const nuevaSesion = await page.request.get(
        baseURL + '/api/auth/yo'
    );

    expect(nuevaSesion.status()).toBe(200);

    const usuario = await nuevaSesion.json();

    expect(usuario.nombreUsuario).toBe('demo_ana');

    await page.goto(
        baseURL + '/paginas/cuenta/perfil.html'
    );

    await expect(page.locator('#nombre-perfil'))
        .toHaveText('demo_ana');

});