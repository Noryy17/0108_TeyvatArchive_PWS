// Menahan pertanyaan beruntun supaya kuota OpenRouter tidak cepat habis.
// Hitungan disimpan di memori, jadi berlaku untuk setiap instance server dan mulai lagi saat server dimuat ulang.
const LIMIT = 6;
const WINDOW = 60000;
const visitors = new Map();

module.exports = (req, res, next) => {
    const now = Date.now();
    // Di Vercel alamat pengunjung ada di header ini. Di komputer lokal header dari luar tidak dipercaya.
    const ip = process.env.VERCEL === '1' ? req.headers['x-real-ip'] : req.socket.remoteAddress;

    for (const [key, times] of visitors) {
        const recent = times.filter(time => now - time < WINDOW);
        if (recent.length) visitors.set(key, recent);
        else visitors.delete(key);
    }

    const times = visitors.get(ip) ?? [];
    if (times.length >= LIMIT) {
        return res.status(429).json({ success: false, message: 'Terlalu banyak pertanyaan. Tunggu satu menit.' });
    }
    visitors.set(ip, [...times, now]);
    next();
};
