const { askAI, modelGroups, chatError } = require('../utils/openrouter');
const { readArchive } = require('../utils/archive-reader');
const { badRequest } = require('../validators/catalog');

const MAX_STEPS = 5;
const TIME_LIMIT = 80000;

const instructions = `Kamu Penjaga Arsip, chatbot untuk Teyvat Archive, arsip data Genshin Impact versi 7.3.

Aturan:
- Ambil data dengan alat ambil_data sebelum menyebut fakta. Jangan menjawab dari ingatan dan jangan menebak angka.
- Jika datanya tidak ada, misalnya susunan tim, saran build, atau peringkat, katakan dalam satu kalimat bahwa arsip tidak punya data itu. Jangan menambahkan saran dari pengetahuanmu sendiri.
- Tolak dengan sopan pertanyaan di luar Genshin Impact dan Teyvat Archive.
- Kamu hanya bisa membaca data. Kamu tidak bisa mengubah data atau membuka akun.
- Jawab dalam bahasa Indonesia, termasuk jika pertanyaannya hanya beberapa kata. Pakai bahasa lain hanya jika penanya menulis kalimat utuh dalam bahasa itu. Nama karakter, barang, dan skill ditulis seperti di data.
- Jawab singkat dan langsung ke isinya.
- Pakai paragraf pendek, daftar dengan "- ", dan **tebal** untuk nama penting. Jangan memakai tabel, judul, atau tautan.`;

const tools = [{
    type: 'function',
    function: {
        name: 'ambil_data',
        description: `Membaca satu endpoint GET Teyvat Archive. Tulis nama sebagai pengganti {nama}, bukan nomor.
/api/characters?search=&rarity=&weapon_type=&region_id=&element_id= : daftar karakter
/api/characters/{nama}/skills : skill dan konstelasi
/api/characters/{nama}/farming?ascension_from=0&ascension_to=6&talent_from=1&talent_to=10&talent_count=1 : bahan upgrade, sumbernya, dan jadwal domain. Pakai talent_to=1 jika hanya ditanya ascension
/api/weapons?search=&rarity=&weapon_type= : senjata
/api/artifacts?search=&rarity= : set artefak dan efeknya
/api/foods?search=&rarity= : makanan
/api/materials?search=&type=&rarity= : material dan tempat mendapatkannya
/api/materials/{nama}/enemies : musuh yang menjatuhkan material
/api/materials/{nama}/domains?day= : domain untuk material
/api/enemies?search=&kind= lalu /api/enemies/{nama} : musuh dan hadiahnya
/api/weekly-bosses lalu /api/weekly-bosses/{nama} : boss mingguan dan hadiahnya
/api/domains?day=&region=&category=&search= lalu /api/domains/{nama} : domain
/api/regions, /api/elements : wilayah dan elemen
Asal wilayah hanya tercatat untuk karakter dan domain.
weapon_type: Sword, Claymore, Polearm, Bow, Catalyst. day: Senin sampai Minggu. region_id dan element_id boleh diisi nama.
Semua parameter boleh dihilangkan. Daftar berisi 20 hasil per halaman, tambahkan limit (maksimal 100) atau page bila perlu.`,
        parameters: {
            type: 'object',
            properties: { path: { type: 'string', description: 'Contoh: /api/characters/Xiao/farming?talent_to=1' } },
            required: ['path'],
            additionalProperties: false
        }
    }
}];

function readQuestion(body) {
    const { message, history = [] } = body ?? {};
    if (typeof message !== 'string' || !message.trim() || message.length > 500) {
        throw badRequest('Pertanyaan wajib diisi, maksimal 500 karakter.');
    }
    const valid = Array.isArray(history) && history.length <= 6 && history.every(h =>
        ['user', 'assistant'].includes(h?.role) && typeof h.text === 'string' && h.text.length <= 6000);
    if (!valid) throw badRequest('Riwayat obrolan tidak valid.');
    return [...history.map(h => ({ role: h.role, content: h.text })), { role: 'user', content: message.trim() }];
}

async function runTool(app, call) {
    try {
        if (call.function.name !== 'ambil_data') return { error: 'Alat tidak tersedia.' };
        return await readArchive(app, JSON.parse(call.function.arguments).path);
    } catch {
        return { error: 'Alamat tidak valid atau data gagal dibaca.' };
    }
}

async function chat(req, res) {
    const question = readQuestion(req.body);
    if (!process.env.OPENROUTER_API_KEY) throw chatError(503, 'Chatbot belum diaktifkan di server ini.');

    const messages = [{ role: 'system', content: instructions }, ...question];
    const sources = new Set();
    const groups = modelGroups();
    const signal = AbortSignal.timeout(TIME_LIMIT);

    // AI boleh meminta data beberapa kali. Pada langkah terakhir AI harus menjawab dengan data yang sudah ada.
    for (let step = 1; step <= MAX_STEPS; step++) {
        const { reply, model } = await askAI(groups, messages, { tools, tool_choice: step < MAX_STEPS ? 'auto' : 'none' }, signal);
        const calls = reply.tool_calls ?? [];
        if (!calls.length) {
            const text = reply.content?.trim();
            if (!text) break;
            return res.json({ success: true, data: { reply: text, sources: [...sources], model } });
        }

        messages.push({ role: 'assistant', content: reply.content ?? '', tool_calls: calls });
        for (const call of calls) {
            const { source, content, error } = await runTool(req.app, call);
            if (source) sources.add(source);
            messages.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(error ? { error } : content) });
        }
    }
    throw chatError(502, 'Chatbot belum menemukan jawabannya. Coba tulis pertanyaan dengan lebih jelas.');
}

module.exports = { chat };
