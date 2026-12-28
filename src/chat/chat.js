const layar = document.getElementById('layar');
const sambutan = document.getElementById('sambutan');
const obrolan = document.getElementById('obrolan');
const form = document.getElementById('kirim');
const pesan = document.getElementById('pesan');
const tombolKirim = form.querySelector('button');
const tombolBaru = document.getElementById('baru');

// Riwayat hanya disimpan di halaman ini. Server tidak menyimpannya ke database.
let riwayat = [];
let permintaan = null;

function elemen(tag, kelas, teks) {
    const el = document.createElement(tag);
    if (kelas) el.className = kelas;
    if (teks) el.textContent = teks;
    return el;
}

// Jawaban selalu dipasang sebagai teks, bukan HTML, supaya tidak bisa menyisipkan skrip.
function isiTeks(induk, teks) {
    teks.split(/\*\*(.+?)\*\*/g).forEach((bagian, i) => {
        if (bagian) induk.append(i % 2 ? elemen('strong', '', bagian) : bagian);
    });
    return induk;
}

function susunJawaban(teks) {
    const hasil = [];
    let daftar = null;
    for (const baris of teks.split('\n').map(b => b.trim())) {
        const butir = baris.match(/^[-*•]\s+(.*)/);
        if (butir) {
            if (!daftar) hasil.push(daftar = elemen('ul'));
            daftar.append(isiTeks(elemen('li'), butir[1]));
        } else {
            daftar = null;
            if (baris) hasil.push(isiTeks(elemen('p'), baris));
        }
    }
    return hasil;
}

function susunSumber(sumber) {
    const baris = elemen('div', 'sumber', 'Data dari');
    for (const alamat of sumber) {
        const tautan = elemen('a', '', 'GET ' + decodeURIComponent(alamat));
        tautan.href = alamat;
        tautan.target = '_blank';
        tautan.rel = 'noopener';
        baris.append(tautan);
    }
    return baris;
}

function gulirKe(el) {
    layar.scrollTo({ top: el.offsetTop - layar.offsetTop - 24 });
}

async function tanyakan(teks) {
    sambutan.hidden = true;
    obrolan.hidden = false;
    tombolBaru.hidden = false;
    tombolKirim.disabled = true;

    const tanya = elemen('div', 'tanya', teks);
    const jawab = elemen('article', 'jawab');
    const isi = elemen('div', 'menunggu', 'Membuka arsip');
    jawab.append(elemen('h2', '', 'Penjaga Arsip'), isi);
    obrolan.append(tanya, jawab);
    gulirKe(tanya);

    const kendali = permintaan = new AbortController();
    try {
        const res = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: teks, history: riwayat.slice(-6) }),
            signal: kendali.signal
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok || !body.success) throw new Error(body.message || 'Chatbot sedang tidak bisa menjawab.');

        const { reply, sources } = body.data;
        isi.replaceWith(...susunJawaban(reply));
        if (sources.length) jawab.append(susunSumber(sources));
        riwayat.push({ role: 'user', text: teks }, { role: 'assistant', text: reply.slice(0, 6000) });
    } catch (err) {
        if (kendali.signal.aborted) return;
        const gagal = elemen('div', 'gagal', err instanceof TypeError ? 'Koneksi terputus.' : err.message);
        const ulang = elemen('button', '', 'Coba lagi');
        ulang.type = 'button';
        ulang.addEventListener('click', () => {
            if (tombolKirim.disabled) return;
            tanya.remove();
            jawab.remove();
            tanyakan(teks);
        });
        gagal.append(ulang);
        isi.replaceWith(gagal);
    } finally {
        if (permintaan === kendali) {
            permintaan = null;
            tombolKirim.disabled = false;
        }
    }
}

function sesuaikanTinggi() {
    pesan.style.height = 'auto';
    pesan.style.height = pesan.scrollHeight + 'px';
}

pesan.addEventListener('input', sesuaikanTinggi);
pesan.addEventListener('keydown', e => {
    // Shift + Enter membuat baris baru. isComposing menjaga keyboard yang masih menyusun kata.
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        form.requestSubmit();
    }
});
form.addEventListener('submit', e => {
    e.preventDefault();
    const teks = pesan.value.trim();
    if (!teks || tombolKirim.disabled) return;
    pesan.value = '';
    sesuaikanTinggi();
    tanyakan(teks);
});
sambutan.addEventListener('click', e => {
    const pilihan = e.target.closest('button');
    if (pilihan) tanyakan(pilihan.textContent);
});
tombolBaru.addEventListener('click', () => {
    permintaan?.abort();
    permintaan = null;
    riwayat = [];
    obrolan.replaceChildren();
    obrolan.hidden = true;
    tombolBaru.hidden = true;
    tombolKirim.disabled = false;
    sambutan.hidden = false;
    pesan.focus();
});
