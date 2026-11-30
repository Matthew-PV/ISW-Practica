const { Given, When, Then } = require('@cucumber/cucumber');
const { expect, request } = require('@playwright/test');
const { passwordDemo } = require('../credenciales.cjs');

const baseURL = 'http://localhost:3010';

// Función auxiliar para localizar las tarjetas

function tarjetas(page) {
    return page.locator('#resultados .tarjeta-plan');
}

// Preparar cinco planes con características diferentes

Given(
    'que existen cinco planes con distintas características',
    async function () {

        this.prefijo = 'FiltrosBDD' + Date.now();

        const autor = await request.newContext({
            baseURL
        });

        try {

            const login = await autor.post('/api/auth/login', {
                data: {
                    email: 'demo_luis@planb.local',
                    password: passwordDemo
                }
            });

            expect(login.ok()).toBe(true);

            const respuestaCiudades = await autor.get(
                '/api/ciudades'
            );

            expect(respuestaCiudades.ok()).toBe(true);

            const ciudades = await respuestaCiudades.json();

            this.madrid = ciudades.find(
                ciudad => ciudad.nombre === 'Madrid'
            );

            const lisboa = ciudades.find(
                ciudad => ciudad.nombre === 'Lisbon'
            );

            expect(this.madrid).toBeDefined();
            expect(lisboa).toBeDefined();

            const planes = [
                {
                    titulo: this.prefijo + ' A',
                    ciudadId: this.madrid.id,
                    tipo: 'Cultura',
                    tarifa: 20,
                    duracionMinutos: 120
                },
                {
                    titulo: this.prefijo + ' B',
                    ciudadId: this.madrid.id,
                    tipo: 'Cultura',
                    tarifa: 50,
                    duracionMinutos: 120
                },
                {
                    titulo: this.prefijo + ' C',
                    ciudadId: this.madrid.id,
                    tipo: 'Cultura',
                    tarifa: 20,
                    duracionMinutos: 240
                },
                {
                    titulo: this.prefijo + ' D',
                    ciudadId: this.madrid.id,
                    tipo: 'Gastronomía',
                    tarifa: 20,
                    duracionMinutos: 120
                },
                {
                    titulo: this.prefijo + ' E',
                    ciudadId: lisboa.id,
                    tipo: 'Cultura',
                    tarifa: 20,
                    duracionMinutos: 120
                }
            ];

            for (const plan of planes) {

                const respuesta = await autor.post(
                    '/api/experiencias',
                    {
                        data: {
                            ...plan,
                            descripcion: 'Plan de prueba Cucumber.',
                            visibilidad: 'PUBLICA'
                        }
                    }
                );

                expect(respuesta.status()).toBe(201);

            }

        } finally {

            await autor.dispose();

        }

    }
);

// Buscar exclusivamente los planes preparados

When(
    'Ana busca los planes de prueba',
    async function () {

        await this.page.goto(
            baseURL +
            '/paginas/experiencias/explorar.html?q=' +
            this.prefijo
        );

        await expect(tarjetas(this.page))
            .toHaveCount(5);

    }
);

// Seleccionar ciudad y categoría

When(
    'selecciona Madrid y la categoría Cultura',
    async function () {

        await this.page.locator('#filtro-ciudad')
            .selectOption(String(this.madrid.id));

        await expect(tarjetas(this.page))
            .toHaveCount(4);

        await this.page.locator('#filtros')
            .getByRole('button', {
                name: 'Cultura',
                exact: true
            }).click();

        await expect(tarjetas(this.page))
            .toHaveCount(3);

    }
);

// Establecer el presupuesto máximo

When(
    'establece un presupuesto máximo de {int} euros',
    async function (presupuesto) {

        await this.page.locator('#filtro-tarifa')
            .fill(String(presupuesto));

        await this.page.locator('#filtro-tarifa')
            .press('Tab');

        await expect(tarjetas(this.page))
            .toHaveCount(2);

    }
);

// Establecer la duración máxima

When(
    'establece una duración máxima de {int} minutos',
    async function (duracion) {

        await this.page.locator('#filtro-duracion')
            .fill(String(duracion));

        await this.page.locator('#filtro-duracion')
            .press('Tab');

    }
);

// Comprobar el resultado de los filtros combinados

Then(
    'solo aparece el plan que cumple todos los filtros',
    async function () {

        await expect(tarjetas(this.page))
            .toHaveCount(1);

        await expect(
            tarjetas(this.page).locator('h3')
        ).toHaveText(this.prefijo + ' A');

        await expect(
            this.page.locator('#total-planes')
        ).toHaveText('1 plan');

    }
);

// Comprobar que los filtros se mantienen

Then(
    'los filtros se conservan al recargar',
    async function () {

        await this.page.reload();

        await expect(tarjetas(this.page))
            .toHaveCount(1);

        await expect(
            tarjetas(this.page).locator('h3')
        ).toHaveText(this.prefijo + ' A');

        await expect(
            this.page.locator('#filtro-ciudad')
        ).toHaveValue(String(this.madrid.id));

        await expect(
            this.page.locator('#filtro-tarifa')
        ).toHaveValue('20');

        await expect(
            this.page.locator('#filtro-duracion')
        ).toHaveValue('120');

        await expect(
            this.page.locator(
                '#filtros button[data-categoria="Cultura"]'
            )
        ).toHaveAttribute('aria-pressed', 'true');

    }
);

// Reducir el presupuesto

When(
    'Ana reduce el presupuesto a {int} euros',
    async function (presupuesto) {

        await this.page.locator('#filtro-tarifa')
            .fill(String(presupuesto));

        await this.page.locator('#filtro-tarifa')
            .press('Tab');

    }
);

// Comprobar la ausencia de resultados

Then(
    'se muestra un aviso de ausencia de resultados',
    async function () {

        await expect(tarjetas(this.page))
            .toHaveCount(0);

        await expect(
            this.page.locator('#sin-resultados')
        ).toBeVisible();

        await expect(
            this.page.locator('#sin-resultados')
        ).toContainText(
            'No hay planes con estos filtros.'
        );

    }
);

// Limpiar los filtros

When(
    'Ana limpia los filtros',
    async function () {

        await this.page.locator('#limpiar-filtros')
            .click();

    }
);

// Comprobar que vuelven todos los planes de prueba

Then(
    'vuelven a aparecer los cinco planes',
    async function () {

        await expect(tarjetas(this.page))
            .toHaveCount(5);

        await expect(
            this.page.locator('#filtro-ciudad')
        ).toHaveValue('');

        await expect(
            this.page.locator('#filtro-tarifa')
        ).toHaveValue('');

        await expect(
            this.page.locator('#filtro-duracion')
        ).toHaveValue('');

        await expect(
            this.page.locator('#sin-resultados')
        ).toBeHidden();

    }
);