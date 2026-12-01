// La foto de perfil se sirve reducida desde Cloudinary.
const mockSubida = { error: null };
const mockUpload = jest.fn();
jest.mock('cloudinary', () => ({
  v2: {
    uploader: {
      upload_stream: (opciones, listo) => ({
        end: () =>
          mockSubida.error
            ? listo(mockSubida.error)
            : listo(null, {
                secure_url:
                  'https://res.cloudinary.com/x/image/upload/v1/planb/perfiles/usuario-1.jpg',
              }),
      }),
      upload: (...argumentos) => mockUpload(...argumentos),
    },
  },
}));
const { subirFotoPerfil, subirFotoDemo } = require('../../src/externos/cloudinary');

beforeEach(() => {
  mockSubida.error = null;
  mockUpload.mockReset();
});

test('devuelve la URL recortada a 300 px con formato y calidad automáticos', async () => {
  await expect(subirFotoPerfil(1, Buffer.from(''))).resolves.toBe(
    'https://res.cloudinary.com/x/image/upload/c_fill,g_face,w_300,h_300,f_auto,q_auto/v1/planb/perfiles/usuario-1.jpg',
  );
});

test('si Cloudinary rechaza la foto de perfil, la promesa se rechaza con su error', async () => {
  mockSubida.error = new Error('rechazada');

  await expect(subirFotoPerfil(1, Buffer.from(''))).rejects.toThrow('rechazada');
});

test('la foto de demo se sube a su carpeta con nombre fijo y devuelve su URL', async () => {
  mockUpload.mockResolvedValue({ secure_url: 'https://res.cloudinary.com/x/demo/ana.jpg' });

  await expect(subirFotoDemo('ana', 'https://origen.example/ana.jpg')).resolves.toBe(
    'https://res.cloudinary.com/x/demo/ana.jpg',
  );
  expect(mockUpload).toHaveBeenCalledWith(
    'https://origen.example/ana.jpg',
    expect.objectContaining({ folder: 'planb/demo', public_id: 'ana', overwrite: true }),
  );
});
