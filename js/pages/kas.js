(function () {
  window.BALAPPages = window.BALAPPages || {};
  window.BALAPPages.kas = function () {
    const A = window.BALAPApp;
    const canDelete = !A.isLocalPreview() && ['admin', 'panitia'].includes(A.getSessionRole());
    const filter = A.getKasFilter();
    const all = A.buildKas();
    const rows = all.filter(r => filter === 'Semua' || (filter === 'Masuk' ? r.masuk > 0 : r.keluar > 0));
    const masuk = A.sum(all.map(r => r.masuk));
    const keluar = A.sum(all.map(r => r.keluar));
    return '<section class="grid g3">' + A.stat('Total kas masuk', A.rp(masuk), 'wallet', '#8A3A42', 'Termasuk saldo awal') + A.stat('Total kas keluar', A.rp(keluar), 'receipt', '#C5162E') + A.stat('Saldo kas', A.rp(A.saldoKas()), 'wallet', '#8E2836') + '</section>' +
      '<section class="card"><h2>' + A.ic('plus') + 'Catat transaksi keuangan</h2><form class="form" id="financeForm"><div class="field"><label for="fJenis">Jenis</label><select id="fJenis"><option value="income">Pemasukan</option><option value="expense">Pengeluaran</option></select></div><div class="field"><label for="fTanggal">Tanggal</label><input id="fTanggal" type="date" required></div><div class="field"><label for="fJumlah">Jumlah</label><input id="fJumlah" type="number" min="1" required></div><div class="field" style="flex:1 1 280px"><label for="fKet">Keterangan</label><input id="fKet" required></div><button class="btn" type="submit">Simpan transaksi</button></form></section>' +
      '<section class="card"><h2>' + A.ic('receipt') + 'Laporan kas BALAP ' + A.D.tahunIni + '</h2><div class="tabs" style="margin-bottom:16px">' + ['Semua', 'Masuk', 'Keluar'].map(f => '<button class="tab" data-action="kas-filter" data-f="' + f + '" aria-pressed="' + (f === filter) + '">' + f + '</button>').join('') + '</div><div class="table-wrap"><table><thead><tr><th>Waktu</th><th>Keterangan</th><th>Kategori</th><th class="num">Masuk</th><th class="num">Keluar</th><th class="num">Saldo</th>' + (canDelete ? '<th>Aksi</th>' : '') + '</tr></thead><tbody>' +
      (rows.length
        ? rows.map(r => '<tr><td>' + A.esc(r.tgl) + '</td><td>' + A.esc(r.ket) + '</td><td><span class="pill">' + A.esc(r.kat) + '</span></td><td class="num in">' + (r.masuk ? A.rp(r.masuk) : '') + '</td><td class="num out">' + (r.keluar ? A.rp(r.keluar) : '') + '</td><td class="num">' + A.rp(r.saldo) + '</td>' +
          (canDelete ? '<td>' + (r.id && r.source && A.canDeleteRecord(r.createdBy) ? '<button class="btn ghost sm danger" data-action="delete-record" data-kind="' + (r.source === 'sale' ? 'sale' : 'finance') + '" data-id="' + A.esc(r.id.replace(/^sale-/, '')) + '">Hapus</button>' : '') + '</td>' : '') + '</tr>').join('')
        : '<tr><td colspan="' + (canDelete ? 7 : 6) + '"><span class="empty">Belum ada transaksi keuangan.</span></td></tr>') + '</tbody></table></div></section>';
  };
})();
