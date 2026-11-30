const { test, expect } = require('@playwright/test');
const { passwordDemo } = require('./credenciales.cjs');

const baseURL = 'http://localhost:3010';

test('El sistema rechaza credenciales incorrectas y permite reintentar', async ({ page }) => {

    test.setTimeout(60000);

    // 1. Abrir la página de inicio de sesión

    await page.goto(
        baseURL + '/paginas/acceso/iniciar-sesion.html'
    );

    const email = page.getByLabel('Email');

    const password = page.getByLabel('Contraseña', {
        exact: true
    });

    const botonEntrar = page.getByRole('button', {
        name: 'Entrar',
        exact: true
    });

    const aviso = page.locator('#error-login');

    // 2. Introducir un correo válido y una contraseña incorrecta

    await email.fill('demo_ana@planb.local');

    await password.fill(passwordDemo + '-incorrecta');

    const [primerIntento] = await Promise.all([

        page.waitForResponse(respuesta =>
            new URL(respuesta.url()).pathname === '/api/auth/login'
            && respuesta.request().method() === 'POST'
        ),

        botonEntrar.click()

    ]);

    // 3. Comprobar que el inicio de sesión es rechazado

    expect(primerIntento.status()).toBe(401);

    await expect(aviso).toBeVisible();

    await expect(aviso)
        .toHaveText('Email o contraseña incorrectos');

    await expect(page).toHaveURL(
        /\/paginas\/acceso\/iniciar-sesion\.html/
    );

    await expect(botonEntrar).toBeEnabled();

    // 4. Comprobar que no existe una sesión autenticada

    const sesionIncorrecta = await page.request.get(
        baseURL + '/api/auth/yo'
    );

    expect(sesionIncorrecta.status()).toBe(401);

    // 5. Intentar entrar con un correo inexistente

    await email.fill(
        'inexistente-' + Date.now() + '@planb.local'
    );

    await password.fill(passwordDemo);

    const [segundoIntento] = await Promise.all([

        page.waitForResponse(respuesta =>
            new URL(respuesta.url()).pathname === '/api/auth/login'
            && respuesta.request().method() === 'POST'
        ),

        botonEntrar.click()

    ]);

    expect(segundoIntento.status()).toBe(401);

    // 6. El mensaje debe ser idéntico para evitar
    // revelar qué correos están registrados

    await expect(aviso).toBeVisible();

    await expect(aviso)
        .toHaveText('Email o contraseña incorrectos');

    expect(await segundoIntento.json())
        .toEqual(await primerIntento.json());

    await expect(botonEntrar).toBeEnabled();

    // 7. Comprobar que sigue sin existir una sesión

    const sesionInexistente = await page.request.get(
        baseURL + '/api/auth/yo'
    );

    expect(sesionInexistente.status()).toBe(401);

    // 8. Introducir las credenciales correctas

    await email.fill('demo_ana@planb.local');

    await password.fill(passwordDemo);

    const [tercerIntento] = await Promise.all([

        page.waitForResponse(respuesta =>
            new URL(respuesta.url()).pathname === '/api/auth/login'
            && respuesta.request().method() === 'POST'
        ),

        botonEntrar.click()

    ]);

    expect(tercerIntento.status()).toBe(200);

    // 9. Comprobar que accede a la bienvenida

    await expect(page).toHaveURL(
        /\/paginas\/cuenta\/bienvenida\.html/
    );

    await expect(page.locator('#nombre-usuario'))
        .toHaveText('demo_ana');

    // 10. Verificar que ahora sí existe una sesión

    const sesionCorrecta = await page.request.get(
        baseURL + '/api/auth/yo'
    );

    expect(sesionCorrecta.status()).toBe(200);

    const usuario = await sesionCorrecta.json();

    expect(usuario.nombreUsuario).toBe('demo_ana');

});