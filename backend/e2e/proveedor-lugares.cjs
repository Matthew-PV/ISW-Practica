const http = require('node:http');

// Municipio ficticio para las pruebas
const municipio = {
    osm_type: 'relation',
    osm_id: 1,
    category: 'boundary',
    type: 'administrative',
    name: 'Madrid',
    namedetails: { name: 'Madrid' },
    address: { country_code: 'es' },
    boundingbox: ['40.3', '40.6', '-3.9', '-3.5'],
    geojson: {
        type: 'Polygon',
        coordinates: [[
            [-3.9, 40.3],
            [-3.5, 40.3],
            [-3.5, 40.6],
            [-3.9, 40.6],
            [-3.9, 40.3]
        ]]
    }
};

// Lugares ficticios con coordenadas válidas
const lugares = [
    {
        osm_type: 'node',
        osm_id: 1001,
        category: 'tourism',
        type: 'museum',
        name: 'Museo de prueba',
        display_name: 'Museo de prueba, Madrid',
        lat: '40.413889',
        lon: '-3.692222',
        address: { country_code: 'es' }
    },
    {
        osm_type: 'node',
        osm_id: 1002,
        category: 'leisure',
        type: 'park',
        name: 'Parque de prueba',
        display_name: 'Parque de prueba, Madrid',
        lat: '40.415',
        lon: '-3.683889',
        address: { country_code: 'es' }
    }
];

async function arrancarProveedor() {

    const servidor = http.createServer((req, res) => {

        const url = new URL(req.url, 'http://127.0.0.1');
        let datos = [];

        if (url.pathname === '/search') {

            if (url.searchParams.get('featureType') === 'city') {

                if (url.searchParams.get('q') === 'Madrid') {
                    datos = [municipio];
                }

            } else {

                const texto = (
                    url.searchParams.get('q') || ''
                ).split(',')[0].trim().toLowerCase();

                datos = lugares.filter(lugar =>
                    lugar.name.toLowerCase().includes(texto)
                );

            }

        } else if (url.pathname === '/lookup') {

            const ids = (
                url.searchParams.get('osm_ids') || ''
            ).split(',');

            datos = lugares.filter(lugar =>
                ids.includes(`N${lugar.osm_id}`)
            );

        } else {

            res.writeHead(404);
            res.end();
            return;

        }

        res.writeHead(200, {
            'Content-Type': 'application/json'
        });

        res.end(JSON.stringify(datos));

    });

    await new Promise((resolve, reject) => {
        servidor.once('error', reject);
        servidor.listen(0, '127.0.0.1', resolve);
    });

    return `http://127.0.0.1:${servidor.address().port}/`;

}

module.exports = arrancarProveedor;