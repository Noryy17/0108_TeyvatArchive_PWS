// Satu tombol untuk menutup semua fitur dan kelompok yang sedang terbuka.
// Tampil atau tidaknya tombol diatur di docs.css.
const tutupSemua = document.createElement('button');
tutupSemua.id = 'tutup-semua';
tutupSemua.type = 'button';
tutupSemua.textContent = 'Tutup semua';
tutupSemua.addEventListener('click', () => {
    // Fitur ditutup lebih dulu, karena hilang dari halaman saat kelompoknya ditutup.
    document.querySelectorAll('.opblock.is-open .opblock-summary-control').forEach(el => el.click());
    const open = [...document.querySelectorAll('.opblock-tag[data-is-open="true"]')];
    open.forEach(el => el.click());
    document.querySelector('.opblock-tag')?.scrollIntoView({ block: 'center' });
});
// Diletakkan di sebelah tombol Authorize. Swagger UI baru menggambar baris itu setelah spesifikasi dimuat.
new MutationObserver(() => {
    const baris = document.querySelector('#swagger-ui .auth-wrapper');
    if (baris && !baris.contains(tutupSemua)) baris.append(tutupSemua);
}).observe(document.getElementById('swagger-ui'), { childList: true, subtree: true });
