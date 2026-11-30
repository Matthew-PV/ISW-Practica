require('./tests/mysql-local.cjs');

const informe = (nombre) => ['html', `reports/${nombre}.html`];

module.exports = {
  default: {
    paths: ['../documentacion/aceptacion/*.feature'],
    require: ['tests/bdd/*.steps.js'],
    tags: '@bdd',
    format: ['progress', informe('cucumber')],
    forceExit: true,
  },
  e2e: {
    paths: ['../documentacion/aceptacion/*.feature'],
    require: ['e2e/steps/*.steps.js'],
    tags: '@e2e',
    format: ['progress', informe('cucumber-e2e')],
  },
};
