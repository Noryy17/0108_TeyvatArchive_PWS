const ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';
const ATTEMPT_LIMIT = 22000;
// Semuanya gratis dan bisa meminta data. openrouter/free tidak dipakai karena bisa memilih model yang terlalu kecil.
const FREE_MODELS = [
    'z-ai/glm-5.3:free', 'google/gemma-4-31b-it:free', 'nvidia/nemotron-3.5-lightning:free',
    'prime-intellect/intellect-4:free', 'particle-ai/particle-1:free', 'google/gemma-4-26b-a4b-it:free'
].join(',');

function chatError(status, message) {
    return Object.assign(new Error(message), { status });
}

// Model dibagi per tiga. OpenRouter pindah model sendiri jika ada yang gagal,
// sedangkan kelompok berikutnya dipakai jika satu kelompok gagal atau terlalu lambat.
function modelGroups() {
    const models = (process.env.OPENROUTER_MODEL || FREE_MODELS).split(',').map(m => m.trim()).filter(Boolean);
    const groups = [];
    while (models.length) groups.push(models.splice(0, 3));
    return groups;
}

async function send(models, messages, options, signal) {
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
    return { reply: choice.message, model: body.model };
}

// Kelompok yang gagal dibuang dari daftar, jadi langkah berikutnya tidak menunggu model yang sama lagi.
async function askAI(groups, messages, options, signal) {
    for (;;) {
        try {
            return await send(groups[0], messages, options, AbortSignal.any([signal, AbortSignal.timeout(ATTEMPT_LIMIT)]));
        } catch (err) {
            if (groups.length === 1 || signal.aborted) throw err;
            groups.shift();
        }
    }
}

module.exports = { askAI, modelGroups, chatError };
