const fs = require('node:fs');
const path = require('node:path');
const { parseEnv } = require('node:util');
const arrancarProveedor = require('./proveedor-lugares.cjs');

const configuracion = parseEnv(
    fs.readFileSync(
        path.join(__dirname, '../.env.e2e'),
        'utf8'
    )
);

const destino = new URL(configuracion.DATABASE_URL);

if (
    destino.protocol !== 'mysql:' ||
    destino.hostname !== '127.0.0.1' ||
    destino.port !== '3309' ||
    destino.pathname !== '/planb_e2e'
) {
    throw new Error(
        'Las pruebas E2E solo permiten MySQL local en 3309/planb_e2e'
    );
}

if (!configuracion.SESSION_SECRET) {
    throw new Error('Falta SESSION_SECRET');
}

process.env.DATABASE_URL = configuracion.DATABASE_URL;
process.env.SESSION_SECRET = configuracion.SESSION_SECRET;
process.env.PORT = '3010';
process.env.SEED_SIN_FOTOS = '1';
process.env.CLOUDINARY_URL = '';
process.env.SMTP_URL = '';

async function arrancar() {

    // Usar el proveedor simulado exclusivamente en E2E
    process.env.NOMINATIM_URL = await arrancarProveedor();

    // Cargar PlanB después de configurar el proveedor
    const app = require('../src/app');

    const servidor = app.listen(3010, '127.0.0.1', () => {

        console.log('Servidor E2E iniciado en http://localhost:3010');
        console.log('Base de datos: planb_e2e');
        console.log('Proveedor de lugares simulado activo');

        process.send?.('listo');

    });

    servidor.on('error', error => {
        console.error(error.message);
        process.exit(1);
    });

}

arrancar().catch(error => {
    console.error(error.message);
    process.exit(1);
});