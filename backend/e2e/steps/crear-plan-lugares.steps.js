const { When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');

// Preparar el formulario del nuevo plan

When(
    'prepara un nuevo plan cultural en Madrid',
    async function () {

        this.tituloPlan = 'Plan Cucumber E2E ' + Date.now();

        await expect(
            this.page.locator(
                '#opciones-tipo input[value="Cultura"]'
            )
        ).toHaveCount(1);

        await this.page.getByRole('button', {
            name: 'Nuevo plan',
            exact: true
        }).click();

        await this.page.locator('#titulo')
            .fill(this.tituloPlan);

        await this.page.locator('#opciones-tipo')
            .getByText('Cultura', {
                exact: true
            }).click();

        await this.page.locator('#ciudad')
            .fill('Madrid');

        await this.page.locator('#descripcion')
            .fill('Recorrido cultural creado con Cucumber.');

        await this.page.locator('#duracion-minutos')
            .fill('180');

        await this.page.locator('#tarifa')
            .fill('15');

    }
);

// Buscar y añadir los lugares

When(
    'busca y añade dos lugares al plan',
    async function () {

        await this.page.locator('#buscar-lugar')
            .fill('prueba');

        await this.page.locator('#boton-buscar-lugar')
            .click();

        const resultados = this.page.locator(
            '#resultados-lugares'
        );

        await expect(
            resultados.locator('.ficha-lugar-nombre')
        ).toHaveText([
            'Museo de prueba',
            'Parque de prueba'
        ]);

        await resultados.getByRole('button', {
            name: 'Añadir Museo de prueba',
            exact: true
        }).click();

        await resultados.getByRole('button', {
            name: 'Añadir Parque de prueba',
            exact: true
        }).click();

        await expect(
            this.page.locator(
                '#lugares-elegidos .ficha-lugar-nombre'
            )
        ).toHaveText([
            'Museo de prueba',
            'Parque de prueba'
        ]);

    }
);

// Escribir las notas de los lugares

When(
    'escribe una nota para cada lugar',
    async function () {

        this.notaMuseo = 'Visitar por la mañana.';
        this.notaParque = 'Pasear después de comer.';

        await this.page.getByLabel(
            'Nota sobre Museo de prueba',
            { exact: true }
        ).fill(this.notaMuseo);

        await this.page.getByLabel(
            'Nota sobre Parque de prueba',
            { exact: true }
        ).fill(this.notaParque);

    }
);

// Publicar el plan

When(
    'publica el plan con lugares',
    async function () {

        await this.page.getByRole('button', {
            name: 'Publicar plan',
            exact: true
        }).click();

        await expect(
            this.page.locator('#texto-aviso')
        ).toHaveText('Plan publicado.');

        await this.page.getByRole('link', {
            name: 'Ver plan',
            exact: true
        }).click();

    }
);

// Comprobar el resultado

Then(
    'puede consultar los lugares y sus notas',
    async function () {

        await expect(
            this.page.locator('#detalle-titulo')
        ).toHaveText(this.tituloPlan);

        await expect(
            this.page.locator('#seccion-lugares')
        ).toBeVisible();

        await expect(
            this.page.locator(
                '#lista-lugares .ficha-lugar-nombre'
            )
        ).toHaveText([
            'Museo de prueba',
            'Parque de prueba'
        ]);

        await expect(
            this.page.locator(
                '#lista-lugares .ficha-lugar-nota'
            )
        ).toHaveText([
            this.notaMuseo,
            this.notaParque
        ]);

    }
);

// Comprobar la persistencia

Then(
    'los lugares permanecen guardados al recargar',
    async function () {

        await this.page.reload();

        await expect(
            this.page.locator('#detalle-titulo')
        ).toHaveText(this.tituloPlan);

        await expect(
            this.page.locator(
                '#lista-lugares .ficha-lugar-nombre'
            )
        ).toHaveText([
            'Museo de prueba',
            'Parque de prueba'
        ]);

        await expect(
            this.page.locator(
                '#lista-lugares .ficha-lugar-nota'
            )
        ).toHaveText([
            this.notaMuseo,
            this.notaParque
        ]);

    }
);