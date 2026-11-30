const { test, expect } = require('@playwright/test');
const { passwordDemo } = require('./credenciales.cjs');

const baseURL = 'http://localhost:3010';

test('El listado de seguidos se actualiza al seguir y dejar de seguir', async ({ page }) => {

    test.setTimeout(90000);

    // 1. Ana inicia sesión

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

    // 2. Consultar el perfil propio

    await page.goto(
        baseURL + '/paginas/cuenta/perfil.html'
    );

    await expect(page.locator('#nombre-perfil'))
        .toHaveText('demo_ana');

    await expect(page.locator('#total-seguidos'))
        .toHaveText('3');

    await page.getByRole('tab', {
        name: 'Siguiendo',
        exact: true
    }).click();

    const lista = page.locator('#lista-seguidos');

    await expect(lista.locator('a', {
        hasText: 'demo_sofia'
    })).toBeVisible();

    await expect(lista.locator('a', {
        hasText: 'demo_elena'
    })).toBeVisible();

    await expect(lista.locator('a', {
        hasText: 'demo_marco'
    })).toBeVisible();

    await expect(lista.locator(
        'a[href="/paginas/social/usuario.html?nombre=demo_luis"]'
    )).toHaveCount(0);

    // 3. Visitar el perfil de Luis

    await page.goto(
        baseURL + '/paginas/social/usuario.html?nombre=demo_luis'
    );

    await expect(page.locator('#nombre-usuario'))
        .toHaveText('demo_luis');

    // 4. Seguir a Luis

    await page.getByRole('button', {
        name: 'Seguir',
        exact: true
    }).click();

    await expect(page.getByRole('button', {
        name: 'Dejar de seguir',
        exact: true
    })).toBeVisible();

    // 5. Comprobar el listado actualizado

    await page.goto(
        baseURL + '/paginas/cuenta/perfil.html'
    );

    await expect(page.locator('#total-seguidos'))
        .toHaveText('4');

    await page.getByRole('tab', {
        name: 'Siguiendo',
        exact: true
    }).click();

    const enlaceLuis = lista.locator(
        'a[href="/paginas/social/usuario.html?nombre=demo_luis"]'
    );

    await expect(enlaceLuis).toBeVisible();

    // 6. Comprobar que persiste después de recargar

    await page.reload();

    await expect(page.locator('#total-seguidos'))
        .toHaveText('4');

    await page.getByRole('tab', {
        name: 'Siguiendo',
        exact: true
    }).click();

    await expect(enlaceLuis).toBeVisible();

    // 7. Acceder al perfil desde el listado

    await enlaceLuis.click();

    await expect(page.locator('#nombre-usuario'))
        .toHaveText('demo_luis');

    // 8. Dejar de seguir a Luis

    await page.getByRole('button', {
        name: 'Dejar de seguir',
        exact: true
    }).click();

    await expect(page.getByRole('button', {
        name: 'Seguir',
        exact: true
    })).toBeVisible();

    // 9. Comprobar que desaparece del listado

    await page.goto(
        baseURL + '/paginas/cuenta/perfil.html'
    );

    await expect(page.locator('#total-seguidos'))
        .toHaveText('3');

    await page.getByRole('tab', {
        name: 'Siguiendo',
        exact: true
    }).click();

    await expect(lista.locator('a', {
        hasText: 'demo_sofia'
    })).toBeVisible();

    await expect(enlaceLuis).toHaveCount(0);

});