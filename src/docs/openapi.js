const { schemas, catalogs, ref, object, array, text, integer, id, weapon, kind } = require('./schemas');
const dataset = require('../data/teyvat-archive-7.3.json');

const paths = {};
const query = (name, schema, description) => ({ name, in: 'query', schema, description });
const pathId = (description, examples) => ({
    name: 'id', in: 'path', required: true, schema: id, description,
    ...(examples ? { examples } : {})
});
// Swagger UI menampilkan examples sebagai daftar pilihan yang mengisi kolomnya. Pilihan pertama terpasang otomatis.
const choices = rows => Object.fromEntries(rows.map(([value, summary], i) => ['contoh' + (i + 1), { summary, value }]));
const optional = (param, rows) => ({ ...param, examples: choices([['', 'Kosong'], ...rows]) });
const searchFor = (...names) => optional(search, names.map(name => [name, name]));
// Label dibaca dari dataset supaya nomor dan namanya selalu cocok.
const bySource = (rows, ...ids) => ids.map(value => [value, value + ' = ' + rows.find(row => row.source_id === value).name]);
const byOrder = (rows, ...names) => names.map(name => {
    const value = rows.findIndex(row => row.name === name) + 1;
    if (!value) throw new Error('Contoh tidak ada di dataset: ' + name);
    return [value, value + ' = ' + name];
});
// Seeder menyimpan wilayah dan elemen sesuai urutan dataset, mulai dari ID 1.
const numbered = rows => rows.map((row, i) => (i + 1) + ' = ' + row.name).join(', ');
const regionList = numbered(dataset.regions);
const elementList = numbered(dataset.elements);
const unique = (rows, key) => [...new Set(rows.map(row => row[key]))].sort();

const paging = [
    query('page', { ...id, maximum: 100000, default: 1 }, 'Halaman ke berapa. Biarkan 1 untuk mulai dari awal.'),
    query('limit', { ...id, maximum: 100, default: 20 }, 'Jumlah hasil per halaman, paling banyak 100.')
];
const search = query('search', { ...text, minLength: 1 },
    'Ketik nama atau sebagian nama. Huruf besar dan kecil dianggap sama.');
const materialId = (...ids) => optional(query('material_id', id, 'Boleh kosong. Nomor material dari **Cari material**.'),
    bySource(dataset.materials, ...ids));
// Seeder melewati karakter yang wilayah atau elemennya belum ada di dataset.
const catalogRows = { ...dataset, characters: dataset.characters.filter(row => row.region_name && row.element_name) };
const characterId = pathId('Nomor karakter. Nomor lain ada di kolom id pada hasil **Cari karakter**.',
    choices(byOrder(catalogRows.characters, 'Anastasya', 'Xiao', 'Furina', 'Hu Tao')));
const success = { success: { type: 'boolean', example: true } };
const message = object({ ...success, message: text });
const json = schema => ({ 'application/json': { schema } });
const errorMessages = {
    400: 'Parameter atau input tidak valid.', 401: 'Kredensial, token atau sesi tidak valid.',
    403: 'Akses dibatasi untuk admin.', 404: 'Data tidak ditemukan.',
    409: 'Data duplikat atau konflik relasi.', 413: 'Body terlalu besar.', 500: 'Kesalahan server.',
    429: 'Terlalu banyak pertanyaan dalam satu menit.', 502: 'Layanan AI bermasalah.',
    503: 'Database atau layanan AI sementara tidak tersedia.', 504: 'Layanan AI terlalu lama menjawab.'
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
        [status]: {
            description: status === 201 ? 'Data berhasil dibuat.' : 'Berhasil.' +
                (list ? ' Jika data kosong [], tidak ada yang cocok.' : ''),
            content: json(schema)
        }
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
        // Kolom search tampil paling atas, page dan limit paling bawah.
        parameters: [...params.filter(p => !paging.includes(p)), ...params.filter(p => paging.includes(p))],
        responses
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
    description: 'Klik **Execute**. Jika status bernilai online, API siap dipakai.'
});
get('/', 'Server', 'Lihat versi API', {
    response: object({ ...success, message: text, version: { ...text, example: '1.0.0' } })
});

operation('post', '/api/auth/register', 'Autentikasi', 'Daftarkan akun pengguna', {
    status: 201, body: 'Register', result: 'Profile', errors: [409],
    description: 'Ganti username, email, dan password di kotak isian, lalu klik **Execute**. ' +
        'Jangan pakai kata sandi akun lain milikmu. Setelah berhasil, lanjut ke **Masuk dan buat sesi**.\n\n' +
        'Akun baru berperan user, jadi belum bisa mengubah data katalog.'
});
operation('post', '/api/auth/login', 'Autentikasi', 'Masuk dan buat sesi', {
    body: 'Login', result: 'Session', errors: [401],
    description: '1. Isi email dan password akunmu, lalu klik **Execute**.\n' +
        '2. Di bagian **Hasil kamu**, salin isi accessToken tanpa tanda kutip.\n' +
        '3. Klik tombol **Authorize** di bagian atas, tempel tokennya, lalu klik **Authorize**.\n\n' +
        'Jangan bagikan token kepada orang lain.'
});
get('/api/auth/me', 'Autentikasi', 'Lihat profil sesi aktif', {
    auth: true, result: 'Profile', description: 'Login dan pasang token di **Authorize** dulu, lalu klik **Execute**.'
});
operation('post', '/api/auth/refresh', 'Autentikasi', 'Tukar refresh token', {
    body: 'Refresh', result: 'Tokens', errors: [401],
    description: 'Pakai ini jika access token sudah habis masa berlakunya. Tempel refreshToken dari hasil login. ' +
        'Setelah itu kedua token lama tidak berlaku, jadi pasang accessToken yang baru di **Authorize**.'
});
operation('post', '/api/auth/logout', 'Autentikasi', 'Akhiri sesi saat ini', {
    auth: true, response: message, description: 'Klik **Execute** untuk keluar. Setelah itu, buka **Authorize** dan klik **Logout** untuk menghapus tokennya.'
});

const filters = {
    rarity: query('rarity', { ...integer, enum: [1, 2, 3, 4, 5] }, 'Pilih jumlah bintang.'),
    weapon_type: query('weapon_type', weapon, 'Pilih jenis senjata: Sword (pedang), Claymore (pedang besar), Polearm (tombak), Bow (busur), atau Catalyst (katalis).'),
    region_id: optional(query('region_id', id, 'Isi angka, bukan nama. ' + regionList + '.'),
        byOrder(dataset.regions, ...dataset.regions.map(row => row.name))),
    origin_region_id: query('origin_region_id', id, 'Isi angka, bukan nama. ' + regionList + '.'),
    element_id: optional(query('element_id', id, 'Isi angka, bukan nama. ' + elementList + '.'),
        byOrder(dataset.elements, ...dataset.elements.map(row => row.name)))
};
// Dataset 7.3 hanya mencatat wilayah untuk karakter.
const noRegion = 'Kosongkan. Dataset belum mencatat wilayah untuk ';
const samples = {
    characters: ['Xiao', 'Furina', 'Hu Tao'],
    weapons: ['Staff of Homa', 'Mistsplitter Reforged', 'Favonius Lance'],
    foods: ['Almond Tofu', 'Sweet Madame', 'Jade Parcels'],
    artifacts: ['Vermillion Hereafter', 'Archaic Petra', "Gladiator's Finale"],
    regions: ['Liyue', 'Mondstadt', 'Fontaine'],
    elements: ['Anemo', 'Pyro', 'Hydro']
};
for (const { path, tag, label, model, fields } of catalogs) {
    const base = '/api/' + path;
    const detail = base + '/{id}';
    const params = [pathId('Nomor ' + label + '. Lihat kolom id pada hasil **Cari ' + label + '**.')];
    const byName = searchFor(...samples[path]);
    const queryParams = [...paging, { ...byName, schema: { ...byName.schema, maxLength: 100 } }];
    for (const key of Object.keys(filters)) {
        if (!fields[key]) continue;
        const empty = key.endsWith('region_id') && path !== 'characters';
        queryParams.push(empty ? query(key, id, noRegion + label + ', jadi hasilnya akan kosong.') : filters[key]);
    }
    if (fields.rarity) queryParams.push(query('source_id', id, 'Boleh kosong. Nomor ' + label + ' di dataset asli' + (path === 'characters' ? ', misalnya 10000149 untuk Anastasya.' : '.')));
    get(base, tag, 'Cari ' + label, {
        list: true, result: model, params: queryParams,
        description: 'Pilih contoh di kolom **search** atau ketik nama lain, lalu klik **Execute**. ' +
            'Kolom lain boleh dikosongkan. Kosongkan semuanya untuk melihat seluruh daftar.\n\n' +
            'Setiap hasil punya id. Pakai angka itu di **Lihat detail ' + label + '**' +
            (path === 'characters' ? ', **Lihat skill dan konstelasi**, dan **Hitung biaya ascension dan talent**.' : '.')
    });
    get(detail, tag, 'Lihat detail ' + label, {
        result: model, errors: [404], params: path === 'characters' ? [characterId]
            : [{ ...params[0], examples: choices(byOrder(catalogRows[path], ...samples[path])) }],
        description: 'Pilih contoh atau isi nomor ' + label + ' lain, lalu klik **Execute**.'
    });

    const write = { admin: true, body: model + 'Input', result: model };
    const locked = 'Khusus admin. Login dengan akun admin, lalu pasang accessToken di **Authorize**. ' +
        'Akun biasa akan ditolak dengan kode 403.\n\n';
    const relationHelp = path === 'characters'
        ? '\n\nregion_id: ' + regionList + '.\n\nelement_id: ' + elementList + '.' : '';
    operation('post', base, tag, 'Tambah ' + label, {
        ...write, status: 201, errors: [409], description: locked + 'Ganti contoh di kotak isian dengan data barumu. Nomor id dibuat otomatis.' + relationHelp
    });
    const update = { ...write, params, errors: [404, 409] };
    operation('put', detail, tag, 'Ganti ' + label, {
        ...update, description: locked + 'Mengganti seluruh isi data. Kolom yang tidak ditulis akan dikosongkan atau kembali ke nilai awal. ' +
            'Untuk mengubah sebagian saja, pakai **Ubah sebagian ' + label + '**.' + relationHelp
    });
    operation('patch', detail, tag, 'Ubah sebagian ' + label, {
        ...update, body: model + 'Patch', description: locked + 'Tulis hanya kolom yang mau diubah, minimal satu.' + relationHelp
    });
    operation('delete', detail, tag, 'Hapus ' + label, {
        admin: true, response: message, params, errors: [404, 409],
        description: locked + 'Data dihapus permanen dan tidak bisa dikembalikan. Periksa nomornya dulu di **Lihat detail ' + label + '**.'
    });
}

const range = (name, minimum, maximum, value, description) =>
    query(name, { ...integer, minimum, maximum, default: value }, description);
const upgrades = [
    characterId,
    range('ascension_from', 0, 6, 0, 'Tahap ascension karaktermu sekarang. Isi 0 jika belum pernah ascension.'),
    range('ascension_to', 0, 6, 6, 'Tahap ascension yang dituju. Paling tinggi 6.'),
    range('talent_from', 1, 10, 1, 'Level talent sekarang.'),
    range('talent_to', 1, 10, 10, 'Level talent yang dituju. Paling tinggi 10.'),
    range('talent_count', 1, 3, 1, 'Berapa talent yang mau dinaikkan. Isi 3 untuk ketiganya.'),
    query('skill_set_id', id, 'Kosongkan, kecuali karakternya punya beberapa set skill. Nomornya ada di **Lihat skill dan konstelasi**.')
];
const costInfo = 'Langsung klik **Execute** untuk contoh Anastasya dari awal sampai maksimal. ' +
    'Untuk karakter lain, pilih contoh atau ganti id. Untuk menghitung dari level karaktermu, ubah kolom from dan to.\n\n' +
    'Tidak mau menghitung satu bagian? Samakan angka from dan to. Biaya EXP tidak termasuk. ' +
    'Jika available bernilai false, data biaya karakter itu belum tersedia.';
get('/api/characters/{id}/skills', 'Karakter', 'Lihat skill dan konstelasi', {
    result: 'Skills', params: [characterId], errors: [404],
    description: 'Pilih contoh atau isi nomor karakter lain, lalu klik **Execute**. Jika skill_sets kosong, data skill karakter itu belum tersedia.'
});
get('/api/characters/{id}/materials', 'Karakter', 'Hitung biaya ascension dan talent', {
    result: 'Costs', params: upgrades, errors: [404], description: costInfo
});
get('/api/characters/{id}/farming', 'Karakter', 'Cari sumber material untuk upgrade', {
    result: 'Farming', params: upgrades, errors: [404],
    description: 'Menampilkan total Mora, daftar material, serta domain dan musuh tempat mendapatkannya.\n\n' + costInfo
});

get('/api/materials', 'Material', 'Cari material', {
    list: true, result: 'Material', params: [...paging, searchFor('Slime', 'Prosperity', 'Crown of Insight', 'Mora'), filters.rarity,
        query('type', { ...text, enum: unique(dataset.materials, 'type') }, 'Pilih jenis material.')],
    description: 'Pilih contoh di kolom **search** atau ketik nama lain, lalu klik **Execute**. Kolom lain boleh dikosongkan.\n\n' +
        'Pakai source_id dari hasilnya di **Cari jadwal domain untuk material** dan **Cari musuh yang menjatuhkan material** untuk mengetahui tempat mendapatkannya.'
});
const materialPath = (...ids) => pathId('Nomor material, yaitu source_id pada hasil **Cari material**.',
    choices(bySource(dataset.materials, ...ids)));
get('/api/materials/{id}', 'Material', 'Lihat detail material', {
    result: 'Material', params: [materialPath(104310, 112002, 100031, 202)], errors: [404],
    description: 'Pilih contoh atau isi nomor material lain, lalu klik **Execute**.'
});

const byKind = query('kind', kind, 'Pilih jenis musuh: common (biasa), elite (elite), world_boss (boss dunia), atau weekly_boss (boss mingguan).');
const findHelp = 'Pilih contoh di kolom **search** atau ketik nama lain, lalu klik **Execute**. ' +
    'Kolom lain boleh dikosongkan.\n\nPakai source_id dari hasilnya untuk melihat hadiahnya.';
const dropInfo = 'Pilih contoh atau isi nomor lain, lalu klik **Execute**. Hadiah di daftar bisa didapat, tetapi tidak selalu muncul. ' +
    'Nilai null berarti datanya belum tersedia.';
get('/api/enemies', 'Musuh', 'Cari musuh dan boss', {
    list: true, result: 'Enemy', params: [...paging, searchFor('Slime', 'Hilichurl', 'Hypostasis'), byKind, materialId(112002, 113016)], material: true, errors: [404],
    description: findHelp
});
get('/api/enemies/{id}', 'Musuh', 'Lihat drop material dan artefak', {
    result: 'EnemyDetail', params: [pathId('Nomor musuh, yaitu source_id pada hasil **Cari musuh dan boss**.',
        choices(bySource(dataset.enemies, 20010301, 20040201, 25134601)))], errors: [404], description: dropInfo
});
get('/api/materials/{id}/enemies', 'Material', 'Cari musuh yang menjatuhkan material', {
    list: true, result: 'Enemy', params: [materialPath(112002, 113016, 113015), ...paging, search, byKind],
    material: true, errors: [404],
    description: 'Pilih contoh atau isi nomor material lain, lalu klik **Execute** untuk melihat musuh yang menjatuhkannya.'
});
get('/api/weekly-bosses', 'Boss mingguan', 'Cari boss mingguan', {
    list: true, result: 'Enemy', params: [...paging, searchFor('Childe', 'Azhdaha', 'Stormterror'), materialId(113015)], material: true, errors: [404],
    description: findHelp
});
get('/api/weekly-bosses/{id}', 'Boss mingguan', 'Lihat hadiah boss mingguan', {
    result: 'EnemyDetail', params: [pathId('Nomor boss, yaitu source_id pada hasil **Cari boss mingguan**.',
        choices(bySource(dataset.enemies, 29030101, 29040101, 29010101)))],
    errors: [404], description: dropInfo
});

const domainFilters = [query('region', { ...text, enum: unique(dataset.domains, 'region_name') }, 'Pilih wilayah.'),
    query('category', { ...text, enum: ['Weapon Ascension Materials', 'Talent Level-Up Material', 'Artifacts'] }, 'Pilih yang mau dicari: Weapon Ascension Materials (material senjata), Talent Level-Up Material (buku talent), atau Artifacts (artefak).'),
    query('day', { ...text, enum: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'] }, 'Pilih hari bermain untuk melihat domain yang buka.')];
const dayInfo = 'Jika days_of_week bernilai null, hari bukanya belum tercatat. Domain seperti itu tidak ikut tampil saat hari dipilih.';
get('/api/domains', 'Domain', 'Cari domain dan jadwal tantangan', {
    list: true, result: 'Domain', params: [...paging, searchFor('Taishan Mansion', 'Forsaken Rift', 'Cecilia Garden'), ...domainFilters, materialId(104310, 104301)], material: true,
    errors: [404], description: 'Pilih hari di kolom **day**, lalu klik **Execute** untuk melihat domain yang buka. Kolom lain boleh dikosongkan.\n\n' + dayInfo
});
get('/api/domains/{id}', 'Domain', 'Lihat syarat dan hadiah tiap tantangan', {
    result: 'DomainDetail', params: [pathId('Nomor domain, yaitu source_id pada hasil **Cari domain dan jadwal tantangan**.',
        choices(bySource(dataset.domains, 46, 29, 37)))], errors: [404],
    description: 'Pilih contoh atau isi nomor domain lain, lalu klik **Execute** untuk melihat level yang disarankan dan hadiahnya.'
});
get('/api/materials/{id}/domains', 'Material', 'Cari jadwal domain untuk material', {
    list: true, result: 'Domain', params: [materialPath(104310, 104301, 104365), ...paging, search, ...domainFilters], material: true,
    errors: [404], description: 'Pilih contoh atau isi nomor material lain, lalu klik **Execute** untuk melihat domain dan hari bukanya.\n\n' + dayInfo
});

operation('post', '/api/chat', 'Chatbot', 'Tanya chatbot', {
    body: 'ChatQuestion', result: 'ChatAnswer', errors: [429, 502, 503, 504],
    description: 'Ganti isi message dengan pertanyaanmu, lalu klik **Execute**. Jawabannya ada di reply. ' +
        'Endpoint yang dibaca chatbot ada di sources.\n\n' +
        'Lebih nyaman lewat [halaman chatbot](/chat). Jawaban disusun AI, jadi periksa sumbernya bila ragu.'
});

module.exports = {
    openapi: '3.0.3',
    info: {
        title: 'Teyvat Archive',
        version: '1.0.0',
        description: 'Telusuri karakter, hitung biaya upgrade, dan cari jadwal farming dari dataset 7.3.\n\n' +
            '**Baru pertama kali? Coba cari satu karakter:**\n\n' +
            '1. Klik **Karakter** di bawah, lalu klik **Cari karakter**.\n' +
            '2. Di kolom **search**, pilih contoh Xiao atau ketik nama lain. Kolom lain biarkan saja.\n' +
            '3. Klik **Execute**. Hasilnya muncul di bagian **Hasil kamu**.\n\n' +
            'Mencari data tidak perlu login. Tanda gembok berarti perlu login.\n\n' +
            '**Belum tahu mau cari apa?** Unduh daftar nama dan ID semua data, lalu pilih yang ingin dicoba.\n\n' +
            '[Unduh data lengkap (Excel)](/api-docs/data-teyvat-archive.xlsx) [Tanya chatbot](/chat) [Buka spesifikasi OpenAPI](/openapi.json)'
    },
    servers: [{ url: '/', description: 'Server saat ini' }],
    tags: Object.entries({
        Karakter: 'Cari karakter, skill, dan biaya upgrade',
        Material: 'Cari bahan dan tempat mendapatkannya',
        Domain: 'Lihat domain dan hari bukanya',
        Musuh: 'Cari musuh dan hadiahnya',
        'Boss mingguan': 'Lihat hadiah boss mingguan',
        Senjata: 'Cari senjata',
        Artefak: 'Cari set artefak dan efeknya',
        Makanan: 'Cari makanan',
        Wilayah: 'Daftar wilayah dan nomornya',
        Elemen: 'Daftar elemen dan nomornya',
        Chatbot: 'Tanya isi arsip dengan bahasa sehari-hari',
        Autentikasi: 'Daftar akun, login, dan logout',
        Server: 'Cek apakah API aktif'
    }).map(([name, description]) => ({ name, description })),
    paths,
    components: {
        securitySchemes: {
            bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT',
                description: 'Buka Autentikasi, jalankan Masuk dan buat sesi, lalu tempel accessToken di sini tanpa tanda kutip. ' +
                    'Jika halaman dimuat ulang, token harus ditempel lagi.' }
        },
        schemas,
        responses: Object.fromEntries(Object.entries(errorMessages).map(([code, description]) =>
            ['Error' + code, { description, content: json(ref('Error')) }]))
    }
};
