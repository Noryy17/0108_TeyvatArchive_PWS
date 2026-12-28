const { IncomingMessage, ServerResponse } = require('node:http');

// Chatbot hanya boleh membaca endpoint ini. Akun, sesi, dan perubahan data tidak termasuk.
const readable = {
    characters: ['skills', 'materials', 'farming'],
    materials: ['enemies', 'domains'],
    weapons: [], foods: [], artifacts: [], regions: [], elements: [],
    enemies: [], 'weekly-bosses': [], domains: []
};
const parents = { region_id: 'regions', origin_region_id: 'regions', element_id: 'elements', material_id: 'materials' };
const hidden = new Set(['id', 'source_id', 'region_id', 'origin_region_id', 'element_id', 'material_id', 'skill_set_id',
    'introduced_in', 'image_url', 'createdAt', 'updatedAt', 'drops_available']);

// Memanggil endpoint sendiri tanpa lewat internet, jadi validasinya sama dengan permintaan biasa.
function get(app, path) {
    return new Promise(resolve => {
        const req = Object.assign(new IncomingMessage(null), { method: 'GET', url: path });
        const res = new ServerResponse(req);
        res.end = body => resolve({ status: res.statusCode, body: JSON.parse(body) });
        app(req, res);
    });
}

// AI menulis nama, sedangkan endpoint memakai nomor. Nama yang sama persis didahulukan.
async function findId(app, resource, value) {
    if (/^\d+$/.test(value)) return value;
    const { body } = await get(app, '/api/' + resource + '?limit=100&search=' + encodeURIComponent(value));
    const name = value.toLowerCase();
    const rows = body.data ?? [];
    const row = rows.find(r => r.name.toLowerCase() === name) ??
        rows.find(r => r.name.toLowerCase().startsWith(name)) ?? rows[0];
    return row && String(row.id ?? row.source_id);
}

// Kolom kosong, nomor, gambar, dan tanggal dibuang supaya data yang dibaca AI lebih pendek.
const useful = (key, value) => value === null || hidden.has(key) ? undefined : value;

async function readArchive(app, path) {
    const url = new URL(String(path), 'http://arsip');
    const [api, resource, item, extra, ...rest] = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);
    if (api !== 'api' || !Object.hasOwn(readable, resource) || rest.length ||
        (extra && !readable[resource].includes(extra))) {
        return { error: 'Endpoint tidak tersedia. Pakai endpoint dari daftar.' };
    }

    let target = '/api/' + resource;
    if (item) {
        const id = await findId(app, resource, item);
        if (!id) return { error: item + ' tidak ada di ' + resource + '.' };
        target += '/' + id + (extra ? '/' + extra : '');
    }
    for (const [key, value] of [...url.searchParams]) {
        if (!value.trim()) url.searchParams.delete(key);
        if (!value.trim() || !parents[key]) continue;
        const id = await findId(app, parents[key], value);
        if (!id) return { error: value + ' tidak ada di ' + parents[key] + '.' };
        url.searchParams.set(key, id);
    }
    target += url.search;

    const { status, body } = await get(app, target);
    if (status !== 200) return { error: body.message };

    delete body.success;
    return { source: target, content: JSON.parse(JSON.stringify(body, useful)) };
}

module.exports = { readArchive };
