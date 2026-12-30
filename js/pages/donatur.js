(function () {
  window.BALAPPages = window.BALAPPages || {};
  window.BALAPPages.donatur = function () {
    const A = window.BALAPApp;
    const rows = A.getServerDonations();
    const canDelete = !A.isLocalPreview() && ['admin', 'panitia'].includes(A.getSessionRole());
    const table = rows && rows.length
      ? '<div class="table-wrap"><table><thead><tr><th>Nama</th><th>WhatsApp</th><th>Barang</th><th>Jumlah</th><th>Catatan</th><th>Status</th><th>Waktu</th>' + (canDelete ? '<th>Aksi</th>' : '') + '</tr></thead><tbody>' + rows.map(item =>
        '<tr><td><strong>' + A.esc(item.nama) + '</strong></td><td>' + A.esc(item.wa) + '</td><td>' + A.esc(item.barang) + '</td><td>' + A.esc(item.jumlah) + '</td><td>' + A.esc(item.alamat || '') + '</td><td><span class="pill y">' + A.esc(item.status) + '</span></td><td>' + A.esc(item.waktu) + '</td>' +
        (canDelete ? '<td>' + (A.canDeleteRecord(item.createdBy) ? '<button class="btn ghost sm danger" data-action="delete-record" data-kind="donation" data-id="' + A.esc(item.id) + '">Hapus</button>' : '') + '</td>' : '') + '</tr>'
      ).join('') + '</tbody></table></div>'
      : '<p class="empty">' + (rows === null
        ? (A.isLocalPreview() ? 'Daftar donasi tersedia setelah Supabase tersambung.' : 'Memuat pendaftaran donasi...')
        : 'Belum ada pendaftaran donasi barang.') + '</p>';
    return '<section class="card"><h2>' + A.ic('box') + 'Pendaftaran donasi barang</h2><p class="card-sub">Informasi pendaftar hanya dapat dilihat oleh Admin dan Panitia.</p>' + table + '</section>';
  };
})();
