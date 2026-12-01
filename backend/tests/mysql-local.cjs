const { existsSync, readFileSync } = require('node:fs');
const { join } = require('node:path');
const { parseEnv } = require('node:util');

const backend = join(__dirname, '..');
const { DATABASE_URL } = parseEnv(readFileSync(join(backend, '.env.test'), 'utf8'));
const archivoLocal = join(backend, '.env.test.local');
const opciones = existsSync(archivoLocal) ? parseEnv(readFileSync(archivoLocal, 'utf8')) : {};

let destino;
try {
  destino = new URL(DATABASE_URL);
} catch {
  throw new Error('DATABASE_URL no es v?lida en backend/.env.test.');
}

if (
  destino.protocol !== 'mysql:' ||
  !['localhost', '127.0.0.1'].includes(destino.hostname) ||
  destino.pathname !== '/planb' ||
  destino.search ||
  destino.hash
) {
  throw new Error('Las pruebas de integraci?n y BDD requieren MySQL local y la base planb.');
}

const puerto = process.env.PLANB_TEST_MYSQL_PORT ?? opciones.PLANB_TEST_MYSQL_PORT ?? '3306';
if (!/^[1-9]\d{0,4}$/.test(puerto) || Number(puerto) > 65535) {
  throw new Error('PLANB_TEST_MYSQL_PORT debe ser un puerto entre 1 y 65535.');
}

// Se usa el destino de pruebas incluso si la terminal tiene una DATABASE_URL de desarrollo.
destino.hostname = '127.0.0.1';
destino.port = puerto;
process.env.DATABASE_URL = destino.href;
