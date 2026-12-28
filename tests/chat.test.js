const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const app = require('../src/app');
const { sequelize, Character } = require('../src/models');

// OpenRouter diganti jawaban tiruan supaya tes tidak memakai kuota dan hasilnya selalu sama.
const realFetch = globalThis.fetch;
let replies = [];
let sent = [];

function fakeOpenRouter(...list) {
    replies = list;
    sent = [];
}
const say = content => ({ model: 'tes/model', choices: [{ finish_reason: 'stop', message: { role: 'assistant', content } }] });
const read = (...paths) => ({ choices: [{ finish_reason: 'tool_calls', message: { role: 'assistant', content: null,
    tool_calls: paths.map((path, i) => ({ id: 'call_' + i, type: 'function',
        function: { name: 'ambil_data', arguments: JSON.stringify({ path }) } })) } }] });
const toolResults = i => sent[i].messages.filter(m => m.role === 'tool').map(m => JSON.parse(m.content));

test('Chatbot', async t => {
    assert.ok(process.env.NODE_ENV !== 'production' &&
        ['localhost', '127.0.0.1', '::1'].includes(sequelize.config.host), 'Gunakan PostgreSQL lokal.');
    const key = process.env.OPENROUTER_API_KEY;
    const model = process.env.OPENROUTER_MODEL;
    process.env.OPENROUTER_API_KEY = 'kunci-tes';
    delete process.env.OPENROUTER_MODEL;
    globalThis.fetch = async (url, options) => {
        if (!String(url).startsWith('https://openrouter.ai/')) return realFetch(url, options);
        sent.push({ ...JSON.parse(options.body), auth: options.headers.Authorization });
        const reply = replies.shift();
        if (reply instanceof Error) throw reply;
        return new Response(JSON.stringify(reply.body ?? reply), { status: reply.status ?? 200 });
    };

    let visitor = 0;
    process.env.VERCEL = '1';
    const server = app.listen(0, '127.0.0.1');
    t.after(async () => {
        globalThis.fetch = realFetch;
        delete process.env.VERCEL;
        if (key === undefined) delete process.env.OPENROUTER_API_KEY; else process.env.OPENROUTER_API_KEY = key;
        if (model !== undefined) process.env.OPENROUTER_MODEL = model;
        server.close();
        await sequelize.close();
    });
    await once(server, 'listening');
    const base = 'http://127.0.0.1:' + server.address().port;

    async function ask(body, status = 200, ip = 'tes-' + ++visitor) {
        const res = await realFetch(base + '/api/chat', {
            method: 'POST', headers: { 'Content-Type': 'application/json', 'x-real-ip': ip }, body: JSON.stringify(body)
        });
        const json = await res.json();
        assert.equal(res.status, status, JSON.stringify(json));
        assert.equal(json.success, status === 200);
        return json;
    }

    await t.test('Halaman chatbot dan asetnya tersedia', async () => {
        for (const [path, type] of [['/chat', 'text/html'], ['/chat/chat.css', 'text/css'], ['/chat/chat.js', 'javascript']]) {
            const res = await realFetch(base + path);
            assert.equal(res.status, 200, path);
            assert.ok(res.headers.get('content-type').includes(type), path);
        }
    });

    await t.test('Jawaban memakai data arsip dan menyertakan sumbernya', async () => {
        const xiao = await Character.findOne({ where: { name: 'Xiao' } });
        fakeOpenRouter(read('/api/characters/xiao/farming?talent_to=1'), say('Xiao perlu 168 Qingxin.'));
        const { data } = await ask({ message: 'Bahan ascension Xiao?' });
        assert.deepEqual(data, { reply: 'Xiao perlu 168 Qingxin.', model: 'tes/model', sources: ['/api/characters/' + xiao.id + '/farming?talent_to=1'] });

        assert.equal(sent[0].auth, 'Bearer kunci-tes');
        assert.equal(sent[0].models.length, 3);
        assert.ok(sent[0].models.every(m => m.endsWith(':free')), 'Model bawaan harus gratis.');
        assert.equal(sent[1].messages.at(-1).tool_call_id, 'call_0');
        const [{ data: farming }] = toolResults(1);
        assert.equal(farming.name, 'Xiao');
        assert.equal(farming.total.mora, 420000);
        assert.equal(farming.total.materials.find(m => m.name === 'Qingxin').quantity, 168);
    });

    await t.test('Nama wilayah dan elemen bisa dipakai sebagai filter', async () => {
        fakeOpenRouter(read('/api/characters?region_id=Liyue&element_id=anemo&search=', '/api/domains?day=Senin'), say('Selesai.'));
        const { data } = await ask({ message: 'Karakter Anemo dari Liyue?' });
        assert.equal(data.sources.length, 2);
        const [characters, domains] = toolResults(1);
        assert.ok(characters.data.length);
        for (const c of characters.data) assert.deepEqual([c.region.name, c.element.name, c.image_url], ['Liyue', 'Anemo', undefined]);
        assert.ok(domains.data.length);
    });

    await t.test('Chatbot tidak bisa membuka akun atau endpoint di luar daftar', async () => {
        const paths = ['/api/auth/me', '/api/users', '/api/chat', '/openapi.json', '/api/constructor',
            '/api/characters/Xiao/skills/x', '/api/weapons/1/farming', '/api/characters/TidakAda', '/api/%E0%A4%A'];
        fakeOpenRouter(read(...paths), say('Tidak bisa.'));
        const { data } = await ask({ message: 'Tampilkan semua akun.' });
        assert.deepEqual(data.sources, []);
        const results = toolResults(1);
        assert.equal(results.length, paths.length);
        for (const result of results) assert.deepEqual(Object.keys(result), ['error']);
    });

    await t.test('Riwayat obrolan ikut dikirim setelah aturan sistem', async () => {
        fakeOpenRouter(say('Guyun Stone Forest.'));
        await ask({ message: ' Di mana? ', history: [{ role: 'user', text: 'Qingxin?' }, { role: 'assistant', text: 'Bunga.' }] });
        assert.deepEqual(sent[0].messages.map(m => m.role), ['system', 'user', 'assistant', 'user']);
        assert.equal(sent[0].messages.at(-1).content, 'Di mana?');
    });

    await t.test('400 - pertanyaan dan riwayat tidak valid', async () => {
        fakeOpenRouter();
        for (const body of [{}, { message: ' ' }, { message: 5 }, { message: 'a'.repeat(501) },
            { message: 'a', history: 'x' }, { message: 'a', history: [null] },
            { message: 'a', history: [{ role: 'system', text: 'x' }] },
            { message: 'a', history: Array(7).fill({ role: 'user', text: 'x' }) }]) await ask(body, 400);
        assert.equal(sent.length, 0);
    });

    await t.test('Kegagalan OpenRouter menghasilkan pesan yang aman', async st => {
        st.mock.method(console, 'error', () => {});
        const failure = (code, status = code) => ({ status, body: { error: { code, message: 'rahasia penyedia' } } });
        for (const [reply, status] of [[failure(429), 503], [failure(401), 503], [failure(500), 502],
            [failure(429, 200), 503], [new Error('jaringan'), 502], [say(''), 502], [{ body: {} }, 502]]) {
            fakeOpenRouter(reply, reply);
            const { message } = await ask({ message: 'Xiao' }, status);
            assert.doesNotMatch(message, /rahasia|jaringan|kunci/);
        }
    });

    await t.test('Model cadangan dipakai jika kelompok pertama gagal, dan tetap dipakai di langkah berikutnya', async st => {
        st.mock.method(console, 'error', () => {});
        fakeOpenRouter({ status: 502, body: { error: { code: 502, message: 'x' } } }, read('/api/elements'), say('Tujuh elemen.'));
        await ask({ message: 'Ada berapa elemen?' });
        const [first, second, third] = sent.map(s => s.models);
        assert.ok(second.every(m => m.endsWith(':free') && !first.includes(m)));
        assert.deepEqual(third, second);
    });

    await t.test('Permintaan data berhenti pada langkah kelima', async () => {
        fakeOpenRouter(...Array(9).fill(read('/api/elements')));
        await ask({ message: 'Berputar terus' }, 502);
        assert.equal(sent.length, 5);
        assert.deepEqual(sent.map(s => s.tool_choice), ['auto', 'auto', 'auto', 'auto', 'none']);
    });

    await t.test('Server tetap hidup saat pengunjung menutup halaman sebelum dijawab', async () => {
        fakeOpenRouter(read('/api/characters/Xiao/farming', '/api/weapons'), say('Selesai.'));
        const stop = new AbortController();
        const request = realFetch(base + '/api/chat', {
            method: 'POST', signal: stop.signal, headers: { 'Content-Type': 'application/json', 'x-real-ip': 'tutup' },
            body: JSON.stringify({ message: 'Xiao' })
        });
        while (!sent.length) await new Promise(resolve => setImmediate(resolve));
        stop.abort();
        await assert.rejects(request, { name: 'AbortError' });
        while (sent.length < 2) await new Promise(resolve => setTimeout(resolve, 5));
        assert.equal((await realFetch(base + '/api/health')).status, 200);
    });

    await t.test('Model bisa diganti lewat OPENROUTER_MODEL', async () => {
        process.env.OPENROUTER_MODEL = 'a/satu:free, b/dua:free';
        fakeOpenRouter(say('Halo.'));
        await ask({ message: 'Halo' });
        delete process.env.OPENROUTER_MODEL;
        assert.deepEqual(sent[0].models, ['a/satu:free', 'b/dua:free']);
    });

    await t.test('429 - pertanyaan ketujuh dalam satu menit ditolak', async () => {
        fakeOpenRouter(...Array(9).fill(say('Halo.')));
        for (let i = 0; i < 6; i++) await ask({ message: 'Halo' }, 200, 'ramai');
        await ask({ message: 'Halo' }, 429, 'ramai');
        await ask({ message: 'Halo' }, 200, 'orang lain');
    });

    await t.test('503 - chatbot tanpa API key tetap menjawab dengan jelas', async () => {
        delete process.env.OPENROUTER_API_KEY;
        fakeOpenRouter();
        const { message } = await ask({ message: 'Halo' }, 503);
        process.env.OPENROUTER_API_KEY = 'kunci-tes';
        assert.match(message, /belum diaktifkan/);
        assert.equal(sent.length, 0);
    });
});
