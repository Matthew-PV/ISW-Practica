const { test, expect } = require('@playwright/test');
const { passwordDemo } = require('./credenciales.cjs');

const baseURL = 'http://localhost:3010';

test('PlanB gestiona correctamente las páginas y recursos inexistentes', async ({ page }) => {

    test.setTimeout(60000);

    // 1. Acceder a una página inexistente sin iniciar sesión

    const respuesta = await page.goto(
        baseURL + '/paginas/pagina-inexistente-e2e.html'
    );

    // 2. Comprobar el código HTTP

    expect(respuesta.status()).toBe(404);

    // 3. Comprobar el contenido de la página

    await expect(page).toHaveTitle(
        'PlanB · Página no encontrada'
    );

    await expect(page.getByRole('heading', {
        name: 'Página no encontrada',
        exact: true
    })).toBeVisible();

    await expect(page.getByText(
        'La dirección que has abierto no existe o ha cambiado.',
        { exact: true }
    )).toBeVisible();

    // 4. Comprobar los enlaces de recuperación

    const enlaceInicio = page.getByRole('link', {
        name: 'Ir al inicio',
        exact: true
    });

    const enlaceExplorar = page.getByRole('link', {
        name: 'Explorar planes',
        exact: true
    });

    await expect(enlaceInicio).toBeVisible();

    await expect(enlaceInicio)
        .toHaveAttribute('href', '/');

    await expect(enlaceExplorar).toBeVisible();

    await expect(enlaceExplorar).toHaveAttribute(
        'href',
        '/paginas/experiencias/explorar.html'
    );

    // 5. Comprobar que una ruta inexistente de la API
    // devuelve JSON y no una página HTML

    const respuestaAPI = await page.request.get(
        baseURL + '/api/recurso-inexistente-e2e'
    );

    expect(respuestaAPI.status()).toBe(404);

    expect(respuestaAPI.headers()['content-type'])
        .toContain('application/json');

    expect(await respuestaAPI.json()).toEqual({
        error: 'Recurso no encontrado'
    });

    // 6. Recuperarse del error volviendo al inicio

    await enlaceInicio.click();

    await expect(page).not.toHaveTitle(
        'PlanB · Página no encontrada'
    );

    // 7. Iniciar sesión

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

    // 8. Acceder a otra página inexistente
    // con la sesión iniciada

    const segundaRespuesta = await page.goto(
        baseURL + '/otra/ruta/inexistente-e2e'
    );

    expect(segundaRespuesta.status()).toBe(404);

    await expect(page.getByRole('heading', {
        name: 'Página no encontrada',
        exact: true
    })).toBeVisible();

    // 9. Recuperarse accediendo a Explorar

    await enlaceExplorar.click();

    await expect(page).toHaveURL(
        /\/paginas\/experiencias\/explorar\.html/
    );

    await expect(page.locator('#titulo-explorar'))
        .toHaveText('Explorar');

    // 10. Comprobar que la sesión sigue funcionando
    // y que se cargan los planes

    await expect(
        page.locator('#resultados .tarjeta-plan').first()
    ).toBeVisible();

    const sesion = await page.request.get(
        baseURL + '/api/auth/yo'
    );

    expect(sesion.ok()).toBe(true);

    const usuario = await sesion.json();

    expect(usuario.nombreUsuario).toBe('demo_ana');

});