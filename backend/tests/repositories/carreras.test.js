// nullSi traduce solo el error de carrera esperado; cualquier otro fallo sigue siendo un error.
const { nullSi } = require('../../src/repositories/shared/carreras');

test('devuelve el resultado de la consulta cuando no falla', async () => {
  await expect(nullSi('P2002', async () => 7)).resolves.toBe(7);
});

test('si la consulta falla con el código indicado, devuelve null', async () => {
  const consulta = async () => {
    throw Object.assign(new Error('duplicado'), { code: 'P2002' });
  };

  await expect(nullSi('P2002', consulta)).resolves.toBeNull();
});

test('si falla con otro código, relanza el error', async () => {
  const consulta = async () => {
    throw Object.assign(new Error('otro'), { code: 'P2025' });
  };

  await expect(nullSi('P2002', consulta)).rejects.toThrow('otro');
});
