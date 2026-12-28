const ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';
// Semuanya gratis. openrouter/free memilih sendiri model gratis yang sedang aktif, jadi cocok sebagai cadangan terakhir.
const FREE_MODELS = 'z-ai/glm-5.3:free,google/gemma-4-31b-it:free,openrouter/free';

function chatError(status, message) {
    return Object.assign(new Error(message), { status });
}

// Mengirim percakapan ke OpenRouter dan mengembalikan pesan AI.
// Jika model pertama gagal, OpenRouter mencoba model berikutnya di daftar.
async function askAI(messages, options, signal) {
    const models = (process.env.OPENROUTER_MODEL || FREE_MODELS).split(',').map(m => m.trim()).filter(Boolean);
    let res;
    let body;
    try {
        res = await fetch(ENDPOINT, {
            method: 'POST',
            headers: {
                Authorization: 'Bearer ' + process.env.OPENROUTER_API_KEY,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                models,
                messages,
                ...options,
                max_completion_tokens: 6000,
                reasoning: { effort: 'low', exclude: true }
            }),
            signal
        });
        body = await res.json();
    } catch {
        if (signal.aborted) throw chatError(504, 'Jawaban terlalu lama. Coba lagi.');
        throw chatError(502, 'Layanan AI tidak bisa dihubungi. Coba lagi.');
    }

    // Kegagalan dari penyedia model bisa datang bersama HTTP 200, jadi isi body tetap diperiksa.
    const choice = body.choices?.[0];
    const error = body.error ?? choice?.error;
    if (!res.ok || error || !choice?.message || choice.finish_reason === 'error') {
        const code = Number(error?.code) || res.status;
        console.error('Chatbot: OpenRouter', code, String(error?.message ?? '').slice(0, 200));
        if (code === 429) throw chatError(503, 'Chatbot sedang ramai atau kuota hari ini habis. Coba lagi nanti.');
        if ([401, 402, 403, 404].includes(code)) throw chatError(503, 'Chatbot belum siap dipakai.');
        throw chatError(502, 'Layanan AI sedang bermasalah. Coba lagi.');
    }
    return choice.message;
}

module.exports = { askAI, chatError };
