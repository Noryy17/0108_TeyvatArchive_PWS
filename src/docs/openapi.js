const { schemas, catalogs, ref, object, array, text, integer, id, rarity, weapon, kind } = require('./schemas');

const paths = {};
const query = (name, schema, description) => ({ name, in: 'query', schema, description });
const pathId = (description, example) => ({
    name: 'id', in: 'path', required: true, schema: id, description,
    ...(example ? { example } : {})
});
const paging = [
    query('page', { ...id, maximum: 100000, default: 1 }, 'Nomor halaman.'),
    query('limit', { ...id, maximum: 100, default: 20 }, 'Jumlah entri per halaman.')
];
const search = query('search', { ...text, minLength: 1 }, 'Cari sebagian nama tanpa membedakan kapital.');
const materialId = query('material_id', id, 'ID material dalam dataset, misalnya 113095.');
const characterId = pathId('Gunakan id lokal dari GET /api/characters?source_id=10000149.');
const success = { success: { type: 'boolean', example: true } };
const message = object({ ...success, message: text });
const json = schema => ({ 'application/json': { schema } });
const errorMessages = {
    400: 'Parameter atau input tidak valid.', 401: 'Kredensial, token atau sesi tidak valid.',
    403: 'Akses dibatasi untuk admin.', 404: 'Data tidak ditemukan.',
    409: 'Data duplikat atau konflik relasi.', 413: 'Body terlalu besar.', 500: 'Kesalahan server.',
    503: 'Database sementara tidak tersedia.'
};

function operation(method, path, tag, summary, options) {
    const { params = [], result, list, body, description, auth, admin, errors = [],
        status = 200, response, material = false } = options;
    const data = result && (list ? array(ref(result)) : ref(result));
    const schema = response || object({
        ...success, data, ...(list ? { pagination: ref('Pagination') } : {}),
        ...(material ? { material: object({ source_id: id, name: text }) } : {})
    });
    const responses = {
        [status]: { description: status === 201 ? 'Data berhasil dibuat.' : 'Berhasil.', content: json(schema) }
    };
    const codes = [...errors, 500];
    if (auth || admin || /^\/api\/(auth|characters|weapons|foods|regions|artifacts|elements)\b/.test(path)) codes.push(503);
    if (params.length || body) codes.push(400);
    if (body) codes.push(413);
    if (auth || admin) codes.push(401);
    if (admin) codes.push(403);
    for (const code of codes) responses[code] = { $ref: '#/components/responses/Error' + code };

    const op = {
        tags: [tag], summary, operationId: method + path.replace(/[{}]/g, '').replace(/[/-]/g, '_'),
        parameters: params, responses
    };
    if (description) op.description = description;
    if (auth || admin) op.security = [{ bearerAuth: [] }];
    if (body) op.requestBody = { required: true, content: json(ref(body)) };
    paths[path] ??= {};
    paths[path][method] = op;
}

const get = (path, tag, summary, options) => operation('get', path, tag, summary, options);

get('/api/health', 'Server', 'Cek status API', {
    response: object({ ...success, status: { ...text, example: 'online' } }),
    description: 'Memeriksa respons Express tanpa menjalankan kueri baru ke database.'
});
get('/', 'Server', 'Lihat versi API', {
    response: object({ ...success, message: text, version: { ...text, example: '1.0.0' } })
});

operation('post', '/api/auth/register', 'Autentikasi', 'Daftarkan akun pengguna', {
    status: 201, body: 'Register', result: 'Profile', errors: [409],
    description: 'Gunakan email uji dan kata sandi tersendiri. Server menetapkan peran user. Field role ditolak.'
});
operation('post', '/api/auth/login', 'Autentikasi', 'Masuk dan buat sesi', {
    body: 'Login', result: 'Session', errors: [401],
    description: 'Salin data.accessToken ke Authorize tanpa awalan Bearer. Jangan bagikan token atau hasil login.'
});
get('/api/auth/me', 'Autentikasi', 'Lihat profil sesi aktif', { auth: true, result: 'Profile' });
operation('post', '/api/auth/refresh', 'Autentikasi', 'Tukar refresh token', {
    body: 'Refresh', result: 'Tokens', errors: [401],
    description: 'Kirim refreshToken aktif sekali. Ganti kedua token lama dan perbarui Authorize.'
});
operation('post', '/api/auth/logout', 'Autentikasi', 'Akhiri sesi saat ini', {
    auth: true, response: message, description: 'Kedua token sesi dicabut. Bersihkan juga nilai di Authorize.'
});

const filters = {
    rarity: query('rarity', rarity, 'Jumlah bintang.'),
    weapon_type: query('weapon_type', weapon, 'Jenis senjata.'),
    region_id: query('region_id', id, 'ID wilayah lokal.'),
    origin_region_id: query('origin_region_id', id, 'ID wilayah asal lokal.'),
    element_id: query('element_id', id, 'ID elemen lokal.')
};
for (const { path, tag, label, model, fields } of catalogs) {
    const base = '/api/' + path;
    const detail = base + '/{id}';
    const params = [pathId('ID lokal dari daftar ' + label + '.')];
    const queryParams = [...paging, { ...search, schema: { ...search.schema, maxLength: 100 } }];
    for (const key of Object.keys(filters)) {
        if (fields[key]) queryParams.push(filters[key]);
    }
    if (fields.rarity) queryParams.push(query('source_id', id, 'ID sumber pada dataset 7.3.'));
    get(base, tag, 'Cari ' + label, {
        list: true, result: model, params: queryParams,
        description: model === 'Character' ? 'Untuk Anastasya, isi source_id dengan 10000149. Gunakan data[0].id pada endpoint karakter.' : undefined
    });
    get(detail, tag, 'Lihat detail ' + label, { result: model, params, errors: [404] });

    const write = { admin: true, body: model + 'Input', result: model };
    const help = 'Khusus admin. Gunakan data uji. ID relasi mengikuti database lokal. ';
    operation('post', base, tag, 'Tambah ' + label, {
        ...write, status: 201, errors: [409], description: help + 'Server mengelola id dan source_id.'
    });
    const update = { ...write, params, errors: [404, 409] };
    operation('put', detail, tag, 'Ganti ' + label, {
        ...update, description: help + 'Field opsional yang dilewatkan kembali ke nilai awal atau null.'
    });
    operation('patch', detail, tag, 'Ubah sebagian ' + label, {
        ...update, body: model + 'Patch', description: help + 'Kirim minimal satu field yang ingin diubah.'
    });
    operation('delete', detail, tag, 'Hapus ' + label, {
        admin: true, response: message, params, errors: [404, 409],
        description: 'Khusus admin. Menghapus data secara permanen. Gunakan hanya ID entri uji milikmu.'
    });
}

const range = (name, minimum, maximum, value, description) =>
    query(name, { ...integer, minimum, maximum, default: value }, description);
const upgrades = [
    characterId,
    range('ascension_from', 0, 6, 0, 'Tahap ascension sekarang.'),
    range('ascension_to', 0, 6, 6, 'Tahap ascension tujuan.'),
    range('talent_from', 1, 10, 1, 'Level awal tiap talent.'),
    range('talent_to', 1, 10, 10, 'Level tujuan tiap talent.'),
    range('talent_count', 1, 3, 1, 'Jumlah talent dengan rentang level yang sama.'),
    query('skill_set_id', id, 'Pilih ID set dari /skills jika ada beberapa pilihan untuk upgrade talent.')
];
const costInfo = 'Level awal tidak dihitung. Samakan awal dan tujuan untuk melewati satu bagian. ' +
    'Biaya EXP tidak termasuk. Jika biaya belum tersedia, available bernilai false dan total bernilai null.';
get('/api/characters/{id}/skills', 'Karakter', 'Lihat skill dan konstelasi', {
    result: 'Skills', params: [characterId], errors: [404],
    description: 'Karakter tanpa set skill dalam dataset memiliki skill_sets kosong.'
});
get('/api/characters/{id}/materials', 'Karakter', 'Hitung biaya ascension dan talent', {
    result: 'Costs', params: upgrades, errors: [404], description: costInfo
});
get('/api/characters/{id}/farming', 'Karakter', 'Cari sumber material untuk upgrade', {
    result: 'Farming', params: upgrades, errors: [404],
    description: 'Lihat total Mora, kebutuhan material, domain dan musuh yang terkait. ' + costInfo
});

get('/api/materials', 'Material', 'Cari material', {
    list: true, result: 'Material', params: [...paging, search, filters.rarity,
        query('type', text, 'Nama tipe lengkap, misalnya Character Talent Material.')]
});
const materialPath = pathId('ID sumber material.', 104365);
get('/api/materials/{id}', 'Material', 'Lihat detail material', {
    result: 'Material', params: [materialPath], errors: [404]
});

const byKind = query('kind', kind, 'Jenis musuh.');
const mobs = [...paging, search, byKind];
const dropInfo = 'Hadiah yang tercatat adalah kemungkinan drop. Nilai null berarti data belum tersedia.';
get('/api/enemies', 'Musuh', 'Cari musuh dan boss', {
    list: true, result: 'Enemy', params: [...mobs, materialId], material: true, errors: [404]
});
get('/api/enemies/{id}', 'Musuh', 'Lihat drop material dan artefak', {
    result: 'EnemyDetail', params: [pathId('ID sumber musuh.', 25134601)], errors: [404], description: dropInfo
});
get('/api/materials/{id}/enemies', 'Material', 'Cari musuh yang menjatuhkan material', {
    list: true, result: 'Enemy', params: [pathId('ID sumber material.', 113093), ...mobs],
    material: true, errors: [404]
});
get('/api/weekly-bosses', 'Boss mingguan', 'Cari boss mingguan', {
    list: true, result: 'Enemy', params: [...paging, search, materialId], material: true, errors: [404]
});
get('/api/weekly-bosses/{id}', 'Boss mingguan', 'Lihat hadiah boss mingguan', {
    result: 'EnemyDetail', params: [pathId('ID sumber boss mingguan.', 29170101)],
    errors: [404], description: dropInfo
});

const domainFilters = [...paging, search, query('region', text, 'Nama wilayah, misalnya Snezhnaya.'),
    query('category', { ...text, enum: ['Weapon Ascension Materials', 'Talent Level-Up Material', 'Artifacts'] }, 'Kategori lengkap.'),
    query('day', text, 'Nama hari dalam bahasa Indonesia atau Inggris, misalnya Senin atau Monday.')];
const dayInfo = 'Filter hari hanya menyertakan tantangan dengan jadwal yang tercatat. Tanpa filter, jadwal yang tidak diketahui bernilai null.';
get('/api/domains', 'Domain', 'Cari domain dan jadwal tantangan', {
    list: true, result: 'Domain', params: [...domainFilters, materialId], material: true,
    errors: [404], description: dayInfo
});
get('/api/domains/{id}', 'Domain', 'Lihat syarat dan hadiah tiap tantangan', {
    result: 'DomainDetail', params: [pathId('ID pintu masuk domain.', 2074)], errors: [404]
});
get('/api/materials/{id}/domains', 'Material', 'Cari jadwal domain untuk material', {
    list: true, result: 'Domain', params: [materialPath, ...domainFilters], material: true,
    errors: [404], description: dayInfo
});

module.exports = {
    openapi: '3.0.3',
    info: {
        title: 'Teyvat Archive',
        version: '1.0.0',
        description: 'Telusuri karakter, hitung biaya upgrade, dan cari jadwal farming dari dataset 7.3.\n\n' +
            'Buka **Server** → **GET /api/health** → **Try it out** → **Execute**. ' +
            'Untuk akses terkunci, gunakan **Autentikasi** lalu **Authorize**.\n\n' +
            '[Buka spesifikasi OpenAPI](/openapi.json)'
    },
    servers: [{ url: '/', description: 'Server saat ini' }],
    tags: ['Server', 'Autentikasi', 'Karakter', 'Material', 'Domain', 'Musuh', 'Boss mingguan',
        'Senjata', 'Artefak', 'Makanan', 'Wilayah', 'Elemen'].map(name => ({ name })),
    paths,
    components: {
        securitySchemes: {
            bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT',
                description: 'Tempel hanya accessToken dari login. Token tidak disimpan setelah halaman dimuat ulang.' }
        },
        schemas,
        responses: Object.fromEntries(Object.entries(errorMessages).map(([code, description]) =>
            ['Error' + code, { description, content: json(ref('Error')) }]))
    }
};
