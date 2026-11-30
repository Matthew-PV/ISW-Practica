const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');

const baseURL = 'http://localhost:3010';

// Función auxiliar para abrir el listado de seguidos

async function abrirSeguidos(page) {

    await page.goto(
        baseURL + '/paginas/cuenta/perfil.html'
    );

    await expect(page.locator('#nombre-perfil'))
        .toHaveText('demo_ana');

    await page.getByRole('tab', {
        name: 'Siguiendo',
        exact: true
    }).click();

}

// Visitar el perfil de Luis

Given(
    'que Ana visita el perfil de Luis',
    async function () {

        await abrirSeguidos(this.page);

        await expect(
            this.page.locator('#total-seguidos')
        ).toHaveText('3');

        await this.page.goto(
            baseURL +
            '/paginas/social/usuario.html?nombre=demo_luis'
        );

        await expect(
            this.page.locator('#nombre-usuario')
        ).toHaveText('demo_luis');

        await expect(
            this.page.getByRole('button', {
                name: 'Seguir',
                exact: true
            })
        ).toBeVisible();

    }
);

// Comenzar a seguir a Luis

When(
    'comienza a seguir a Luis',
    async function () {

        await this.page.getByRole('button', {
            name: 'Seguir',
            exact: true
        }).click();

        await expect(
            this.page.getByRole('button', {
                name: 'Dejar de seguir',
                exact: true
            })
        ).toBeVisible();

    }
);

// Comprobar el listado de seguidos

Then(
    'Luis aparece en su listado de seguidos',
    async function () {

        await abrirSeguidos(this.page);

        await expect(
            this.page.locator('#total-seguidos')
        ).toHaveText('4');

        await expect(
            this.page.locator(
                '#lista-seguidos a[href="/paginas/social/usuario.html?nombre=demo_luis"]'
            )
        ).toBeVisible();

    }
);

// Comprobar la persistencia del seguimiento

Then(
    'el seguimiento permanece al recargar',
    async function () {

        await this.page.reload();

        await expect(
            this.page.locator('#total-seguidos')
        ).toHaveText('4');

        await this.page.getByRole('tab', {
            name: 'Siguiendo',
            exact: true
        }).click();

        await expect(
            this.page.locator(
                '#lista-seguidos a[href="/paginas/social/usuario.html?nombre=demo_luis"]'
            )
        ).toBeVisible();

    }
);

// Dejar de seguir a Luis

When(
    'Ana deja de seguir a Luis',
    async function () {

        await this.page.locator(
            '#lista-seguidos a[href="/paginas/social/usuario.html?nombre=demo_luis"]'
        ).click();

        await expect(
            this.page.locator('#nombre-usuario')
        ).toHaveText('demo_luis');

        await this.page.getByRole('button', {
            name: 'Dejar de seguir',
            exact: true
        }).click();

        await expect(
            this.page.getByRole('button', {
                name: 'Seguir',
                exact: true
            })
        ).toBeVisible();

    }
);

// Comprobar que desaparece del listado

Then(
    'Luis desaparece de su listado de seguidos',
    async function () {

        await abrirSeguidos(this.page);

        await expect(
            this.page.locator('#total-seguidos')
        ).toHaveText('3');

        await expect(
            this.page.locator('#lista-seguidos a', {
                hasText: 'demo_sofia'
            })
        ).toBeVisible();

        await expect(
            this.page.locator(
                '#lista-seguidos a[href="/paginas/social/usuario.html?nombre=demo_luis"]'
            )
        ).toHaveCount(0);

    }
);