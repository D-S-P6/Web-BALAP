(function () {
  window.BALAPPages = window.BALAPPages || {};
  window.BALAPPages.stok = function () {
    const A = window.BALAPApp;
    const canEditGarap = A.getSessionRole() === 'admin' && !A.isLocalPreview();
    const canManageGarap = ['admin', 'panitia'].includes(A.getSessionRole()) && !A.isLocalPreview();
    const serverStock = A.getServerStock();
    const stockLoadState = A.getServerStockLoadState();
    const stock = serverStock || (stockLoadState === 'loading' || stockLoadState === 'error' ? [] : A.psKode.map(k => ({
      code: k,
      name: A.psMap[k].nama,
      category: A.psMap[k].isi,
      color: A.psMap[k].warna,
      incoming: A.D.karung[k].masuk
    })));
    const cards = stock.map(s => '<div class="card stat" style="--c:' + A.esc(s.color || '#8E2836') + '"><div><div class="stat-label">' + A.esc(s.name) + ' (' + A.esc(s.code) + ')</div><div class="stat-value">' + s.incoming + ' karung terisi</div></div></div>').join('');
    const stockContent = stock.length
      ? cards
      : (stockLoadState === 'loading'
        ? '<p class="empty" role="status">Memuat jumlah stok dari server...</p>'
        : (stockLoadState === 'error'
          ? '<p class="empty" role="alert">Jumlah stok tidak dapat dimuat. Periksa koneksi dan coba lagi.</p>'
          : '<p class="empty">Data stok belum tersedia.</p>'));
    const serverGarap = A.getServerGarap();
    const reportData = serverGarap || [];
    const garapFields = [
      ['ps1', 'PS1'], ['ps2', 'PS2'], ['ps3Anak', 'PS3 Anak'],
      ['ps3Seragam', 'PS3 Seragam'], ['ps3Cowok', 'PS3 Cowok'],
      ['ps3Religi', 'PS3 Religi'], ['ps3Lainnya', 'PS3 Lain-lain'],
      ['ps4', 'PS4'], ['ps5', 'PS5'], ['boxPs4', 'Box PS4']
    ];
    const garapInputs = garapFields.map(field =>
      '<div class="field"><label for="stock-g-' + field[0] + '">' + field[1] +
      '</label><input id="stock-g-' + field[0] + '" name="' + field[0] + '" type="number" min="0" step="1" value="0" required></div>'
    ).join('');
    const columnTotals = new Array(10).fill(0);
    const formatDate = value => {
      const date = new Date(String(value) + 'T00:00:00');
      return Number.isNaN(date.getTime()) ? A.esc(value) : date.toLocaleDateString('id-ID');
    };
    const reportRows = reportData.map(row => {
      const values = [row.ps1, row.ps2, row.ps3Anak, row.ps3Seragam, row.ps3Cowok, row.ps3Religi, row.ps3Lainnya, row.ps4, row.ps5, row.boxPs4].map(Number);
      values.forEach((value, index) => { columnTotals[index] += value; });
      const total = values.reduce((sum, value) => sum + value, 0);
      return '<tr><td>' + formatDate(row.date) + '</td>' + values.map(value => '<td class="num">' + value + '</td>').join('') + '<td class="num"><strong>' + total + '</strong></td>' +
        (canManageGarap ? '<td>' + (canEditGarap ? '<button class="btn ghost sm" data-action="edit-garap" data-id="' + A.esc(row.id) + '">Edit</button> ' : '') + (A.canDeleteRecord(row.createdBy) ? '<button class="btn ghost sm danger" data-action="delete-record" data-kind="garap" data-id="' + A.esc(row.id) + '">Hapus</button>' : '') + '</td>' : '') + '</tr>';
    });
    const grandTotal = columnTotals.reduce((sum, value) => sum + value, 0);
    const totalRow = '<tr><td>Total</td>' + columnTotals.map(value => '<td class="num">' + value + '</td>').join('') + '<td class="num">' + grandTotal + '</td>' + (canManageGarap ? '<td></td>' : '') + '</tr>';
    const history = A.getServerStockHistory() || A.stockHistory();
    const canDelete = ['admin', 'panitia'].includes(A.getSessionRole()) && !A.isLocalPreview();
    const historyRows = history.slice().reverse().map(h =>
      '<tr><td>' + A.esc(h.waktu) + '</td><td>' + A.esc(h.ps) + '</td><td><strong>+' + h.jumlah + ' karung</strong></td><td>' + h.setelah + ' karung</td><td>' + A.esc(h.petugas) + '</td>' +
      (canDelete ? '<td>' + (h.id && !h.isBaseline && A.canDeleteRecord(h.createdBy) ? '<button class="btn ghost sm danger" data-action="delete-record" data-kind="stock" data-id="' + A.esc(h.id) + '">Hapus</button>' : '') + '</td>' : '') + '</tr>'
    ).join('');
    const garapForm = canEditGarap
      ? '<section class="card"><h2>' + A.ic('plus') + 'Isi atau ubah rekap karung</h2><p class="card-sub">Satu rekap per tanggal. Simpan tanggal yang sama untuk memperbarui angkanya.</p><form class="form" id="stockGarapForm"><div class="field"><label for="stock-g-date">Tanggal</label><input id="stock-g-date" name="date" type="date" required></div>' + garapInputs + '<button class="btn" type="submit">Simpan rekap</button></form></section>'
      : '';
    const garapTable = !serverGarap && !A.isLocalPreview()
      ? '<p class="empty" role="status">Memuat rekap karung...</p>'
      : (reportRows.length
        ? '<div class="table-wrap garap-report-wrap"><table class="garap-report" aria-label="Rekap jumlah karung, container, dan box"><thead><tr><th rowspan="3">Tanggal</th><th colspan="11">Jumlah Karung &amp; Container &amp; Box</th>' + (canManageGarap ? '<th rowspan="3">Aksi</th>' : '') + '</tr><tr><th rowspan="2">PS1</th><th rowspan="2">PS2</th><th colspan="5">PS3</th><th rowspan="2">PS4</th><th rowspan="2">PS5</th><th rowspan="2">Box PS4</th><th rowspan="2">Total</th></tr><tr><th>Anak</th><th>Seragam</th><th>Cowok</th><th>Religi</th><th>Lainnya</th></tr></thead><tbody>' + reportRows.join('') + '</tbody><tfoot>' + totalRow + '</tfoot></table></div>'
        : '<p class="empty">Belum ada rekap karung.</p>');
    return '<section class="card"><h2>' + A.ic('box') + 'Stok karung per Pit Stop</h2><p class="card-sub">Pendataan berdasarkan jumlah karung, bukan jumlah barang.</p><div class="grid g4">' + stockContent + '</div></section>' +
      (stock.length ? '<section class="card"><h2>' + A.ic('plus') + 'Tambah karung</h2><form class="form" id="karungForm"><div class="field"><label for="kPS">Pit Stop</label><select id="kPS">' + stock.map(s => '<option value="' + A.esc(s.code) + '">' + A.esc(s.code) + '</option>').join('') + '</select></div><div class="field"><label for="kJml">Jumlah karung</label><input id="kJml" type="number" min="1" max="200" value="1" required></div><button class="btn" type="submit">' + A.ic('plus', 18) + 'Tambah</button></form></section>' : '<section class="card"><p class="empty">Tambahkan data Pit Stop terlebih dahulu.</p></section>') +
      garapForm +
      '<section class="card"><h2>' + A.ic('receipt') + 'Daftar karung</h2><p class="card-sub">Rekap jumlah karung, container, dan box per tanggal.</p>' + garapTable + '</section>' +
      '<section class="card"><h2>' + A.ic('receipt') + 'Riwayat perubahan stok</h2>' + (history.length ? '<div class="table-wrap"><table><thead><tr><th>Waktu</th><th>Pit Stop</th><th>Perubahan</th><th>Stok setelah</th><th>Petugas</th>' + (canDelete ? '<th>Aksi</th>' : '') + '</tr></thead><tbody>' + historyRows + '</tbody></table></div>' : '<p class="empty">Belum ada perubahan stok.</p>') + '</section>';
  };
})();
