// Configuración de ESLint de todo el repositorio. Vive en la raíz para alcanzar backend/ y
// frontend/js/; las dependencias se instalan en backend/, por eso se cargan desde allí.
// Se ejecuta con `npm run lint` desde backend/.
const { createRequire } = require('node:module');
const requerir = createRequire(`${__dirname}/backend/package.json`);
const js = requerir('@eslint/js');
const globals = requerir('globals');
const prettier = requerir('eslint-config-prettier');
const fs = require('node:fs');

// El JS del frontend son scripts clásicos que comparten funciones globales: lo que declara
// js/shared/*.js (y lo que una página cuelga de `window`) lo usan otras páginas, así que se lee
// del código en vez de listarlo a mano.
const RAIZ_JS = `${__dirname}/frontend/js`;
const COMPARTIDOS = Object.fromEntries(
  fs
    .readdirSync(RAIZ_JS, { recursive: true })
    .filter((archivo) => archivo.endsWith('.js'))
    .flatMap((archivo) => {
      const codigo = fs.readFileSync(`${RAIZ_JS}/${archivo}`, 'utf8');
      const patron = archivo.startsWith('shared')
        ? /^(?:async function|function|const|let|var) (\w+)/gm
        : /^\s*window\.(\w+) =/gm;
      return [...codigo.matchAll(patron)];
    })
    .map((coincidencia) => [coincidencia[1], 'writable']),
);

module.exports = [
  {
    ignores: [
      '**/node_modules/',
      '**/coverage/',
      '**/reports/',
      'backend/prisma/migrations/',
      'frontend/vendor/',
      '.planes/',
    ],
  },
  js.configs.recommended,
  {
    // `const { id, ...resto } = x` es la forma de quitar propiedades de un objeto
    rules: { 'no-unused-vars': ['error', { ignoreRestSiblings: true }] },
  },
  {
    files: ['backend/**/*.{js,cjs}', 'eslint.config.js'],
    languageOptions: { sourceType: 'commonjs', globals: globals.node },
  },
  {
    files: ['backend/tests/**/*.{js,cjs}'],
    languageOptions: { globals: globals.jest },
  },
  {
    files: ['frontend/js/**/*.js'],
    languageOptions: {
      sourceType: 'script',
      // turnstile es el script de Cloudflare cargado desde el HTML
      globals: { ...globals.browser, ...COMPARTIDOS, turnstile: 'readonly' },
    },
    // En scripts clásicos lo declarado arriba del todo es global: puede usarlo otro archivo
    rules: {
      'no-unused-vars': ['error', { vars: 'local', ignoreRestSiblings: true }],
      'no-redeclare': ['error', { builtinGlobals: false }],
    },
  },
  {
    files: ['backend/tests/frontend/**/*.js'],
    languageOptions: { globals: { ...globals.browser, ...COMPARTIDOS } },
  },
  prettier,
];
