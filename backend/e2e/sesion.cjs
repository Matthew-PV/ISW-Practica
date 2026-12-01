const { expect } = require('@playwright/test');
const { passwordDemo } = require('./credenciales.cjs');

const baseURL = 'http://localhost:3010';

// Inicia sesión desde el navegador con una cuenta demo y espera a ver su nombre
async function iniciarSesion(page, usuario = 'demo_ana') {
  await page.goto(baseURL + '/paginas/acceso/iniciar-sesion.html');

  await page.getByLabel('Email').fill(usuario + '@planb.local');

  await page.getByLabel('Contraseña', { exact: true }).fill(passwordDemo);

  await page.getByRole('button', { name: 'Entrar', exact: true }).click();

  await expect(page.locator('#nombre-usuario')).toHaveText(usuario);
}

module.exports = { iniciarSesion };
