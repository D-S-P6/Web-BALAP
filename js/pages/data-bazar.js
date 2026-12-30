(function () {
  window.BALAPPages = window.BALAPPages || {};
  window.BALAPPages['data-bazar'] = function () {
    const A = window.BALAPApp;
    const canDelete = !A.isLocalPreview() && ['admin', 'panitia'].includes(A.getSessionRole());
    const deleteButton = (kind, id, createdBy) => A.canDeleteRecord(createdBy) && id
      ? '<button class="btn ghost sm danger" data-action="delete-record" data-kind="' + kind + '" data-id="' + A.esc(id) + '">Hapus</button>'
      : '';
    const sales = A.getServerSales() || [];
    const garap = A.getServerGarap() || [];
    const finance = A.getServerFinance() || [];
    const kosong = '<span class="data-placeholder">Belum ada data</span>';
    const formatDate = value => {
      if (!value) return '';
      const date = new Date(String(value) + 'T00:00:00');
      return Number.isNaN(date.getTime()) ? A.esc(value) : date.toLocaleDateString('id-ID');
    };
    const daily = {};
    sales.forEach(row => {
      if (!daily[row.date]) daily[row.date] = { rupiah: 0, voucher: 0, qris: 0, total: 0 };
      daily[row.date].rupiah += row.rupiah;
      daily[row.date].voucher += row.voucher;
      daily[row.date].qris += row.qris;
      daily[row.date].total += row.total;
    });
    const dailyRows = Object.keys(daily).sort().map(date =>
      '<tr><td>' + formatDate(date) + '</td><td class="num">' + A.rp(daily[date].rupiah) +
      '</td><td class="num">' + A.rp(daily[date].voucher) + '</td><td class="num">' +
      A.rp(daily[date].qris) + '</td><td class="num">' + A.rp(daily[date].total) + '</td></tr>'
    ).join('');
    const totalSales = sales.reduce((total, row) => ({
      rupiah: total.rupiah + row.rupiah,
      voucher: total.voucher + row.voucher,
      qris: total.qris + row.qris,
      total: total.total + row.total
    }), { rupiah: 0, voucher: 0, qris: 0, total: 0 });
    const garapFields = [
      ['ps1', 'PS1'], ['ps2', 'PS2'], ['ps3Anak', 'PS3 Anak'],
      ['ps3Seragam', 'PS3 Seragam'], ['ps3Cowok', 'PS3 Cowok'],
      ['ps3Religi', 'PS3 Religi'], ['ps3Lainnya', 'PS3 Lain-lain'],
      ['ps4', 'PS4'], ['ps5', 'PS5'], ['boxPs4', 'Box PS4']
    ];
    const garapInputs = garapFields.map(field =>
      '<div class="field"><label for="g-' + field[0] + '">' + field[1] +
      '</label><input id="g-' + field[0] + '" type="number" min="0" step="1" value="0" required></div>'
    ).join('');
    const saleRows = sales.map(row =>
      '<tr><td><strong>' + A.esc(row.code) + '</strong></td><td>' + formatDate(row.date) +
      '</td><td class="num">' + A.rp(row.rupiah) + '</td><td class="num">' +
      A.rp(row.voucher) + '</td><td class="num">' + A.rp(row.qris) +
      '</td><td class="num"><strong>' + A.rp(row.total) + '</strong></td>' +
      (canDelete ? '<td>' + deleteButton('sale', row.id, row.createdBy) + '</td>' : '') + '</tr>'
    ).join('');
    const garapRows = garap.map(row =>
      '<tr><td>' + formatDate(row.date) + '</td><td class="num">' + row.ps1 +
      '</td><td class="num">' + row.ps2 + '</td><td class="num">' + row.ps3Anak +
      '</td><td class="num">' + row.ps3Seragam + '</td><td class="num">' + row.ps3Cowok +
      '</td><td class="num">' + row.ps3Religi + '</td><td class="num">' + row.ps3Lainnya +
      '</td><td class="num">' + row.ps4 + '</td><td class="num">' + row.ps5 +
      '</td><td class="num">' + row.boxPs4 + '</td><td class="num"><strong>' +
      row.total + '</strong></td>' + (canDelete ? '<td>' + deleteButton('garap', row.id, row.createdBy) + '</td>' : '') + '</tr>'
    ).join('');
    const income = A.sum(finance.map(row => row.income));
    const expense = A.sum(finance.map(row => row.expense));
    const financeRows = finance.map(row =>
      '<tr><td>' + A.esc(row.date) + '</td><td>' + A.esc(row.description) +
      '</td><td>' + A.esc(row.category) + '</td><td class="num">' +
      (row.income ? A.rp(row.income) : '') + '</td><td class="num">' +
      (row.expense ? A.rp(row.expense) : '') + '</td>' +
      (canDelete ? '<td>' + (row.source === 'finance' ? deleteButton('finance', row.id, row.createdBy) : '') + '</td>' : '') + '</tr>'
    ).join('');

    return '<section class="card"><h2>' + A.ic('file') + 'Rekap BALAP 15</h2>' +
      '<p class="card-sub">Catatan penjualan, garap karung, dan keuangan.</p></section>' +
      '<section class="grid g3">' +
        '<article class="card data-status"><span>Penjualan per Pit Stop</span><strong>' + sales.length + ' catatan</strong></article>' +
        '<article class="card data-status"><span>Garap karung</span><strong>' + garap.length + ' catatan</strong></article>' +
        '<article class="card data-status"><span>Laporan kas</span><strong>' + finance.length + ' transaksi</strong></article>' +
      '</section>' +
      '<section class="card"><h2>' + A.ic('plus') + 'Catat penjualan</h2><p class="card-sub">Satu catatan per Pit Stop dan tanggal. Panitia tidak dapat menimpa catatan milik akun lain.</p><form class="form" id="saleForm">' +
        '<div class="field"><label for="saleDate">Tanggal</label><input id="saleDate" type="date" required></div>' +
        '<div class="field"><label for="salePitStop">Pit Stop</label><select id="salePitStop">' + ['PS1', 'PS2', 'PS3', 'PS4', 'PS5'].map(code => '<option value="' + code + '">' + code + '</option>').join('') + '</select></div>' +
        '<div class="field"><label for="saleRupiah">Rupiah</label><input id="saleRupiah" type="number" min="0" step="1" value="0" required></div>' +
        '<div class="field"><label for="saleVoucher">Voucher</label><input id="saleVoucher" type="number" min="0" step="1" value="0" required></div>' +
        '<div class="field"><label for="saleQris">QRIS</label><input id="saleQris" type="number" min="0" step="1" value="0" required></div>' +
        '<button class="btn" type="submit">Simpan penjualan</button></form></section>' +
      '<section class="card"><h2>' + A.ic('chart') + 'Rekap penjualan per Pit Stop</h2><p class="card-sub">Rupiah, Voucher, QRIS, dan total per tanggal.</p>' +
        '<div class="table-wrap"><table><thead><tr><th>Pit Stop</th><th>Tanggal</th><th class="num">Rupiah</th><th class="num">Voucher</th><th class="num">QRIS</th><th class="num">Total</th>' + (canDelete ? '<th>Aksi</th>' : '') + '</tr></thead><tbody>' +
          (saleRows || '<tr><td colspan="' + (canDelete ? 7 : 6) + '">' + kosong + '</td></tr>') +
          '<tr><td colspan="2"><strong>Total</strong></td><td class="num"><strong>' + A.rp(totalSales.rupiah) +
          '</strong></td><td class="num"><strong>' + A.rp(totalSales.voucher) +
          '</strong></td><td class="num"><strong>' + A.rp(totalSales.qris) +
          '</strong></td><td class="num"><strong>' + A.rp(totalSales.total) + '</strong></td>' + (canDelete ? '<td></td>' : '') + '</tr>' +
        '</tbody></table></div></section>' +
      '<section class="card"><h2>' + A.ic('receipt') + 'Rekonsiliasi penjualan harian</h2><div class="table-wrap"><table><thead><tr><th>Tanggal</th><th class="num">Rupiah</th><th class="num">Voucher</th><th class="num">QRIS</th><th class="num">Total</th></tr></thead><tbody>' +
          (dailyRows || '<tr><td colspan="5">' + kosong + '</td></tr>') +
          '<tr><td><strong>Grand total</strong></td><td class="num"><strong>' + A.rp(totalSales.rupiah) +
          '</strong></td><td class="num"><strong>' + A.rp(totalSales.voucher) +
          '</strong></td><td class="num"><strong>' + A.rp(totalSales.qris) +
          '</strong></td><td class="num"><strong>' + A.rp(totalSales.total) + '</strong></td></tr>' +
        '</tbody></table></div></section>' +
      '<section class="card"><h2>' + A.ic('plus') + 'Catat garap karung</h2><p class="card-sub">Setiap tanggal menyimpan satu rekap sesi. Panitia tidak dapat menimpa catatan milik akun lain.</p><form class="form" id="garapForm">' +
        '<div class="field"><label for="g-date">Tanggal / sesi</label><input id="g-date" type="date" required></div>' + garapInputs +
        '<button class="btn" type="submit">Simpan garap</button></form></section>' +
      '<section class="card"><h2>' + A.ic('box') + 'Rekap garap karung</h2><div class="table-wrap"><table><thead><tr><th>Tanggal / sesi</th><th class="num">PS1</th><th class="num">PS2</th><th class="num">PS3 Anak</th><th class="num">PS3 Seragam</th><th class="num">PS3 Cowok</th><th class="num">PS3 Religi</th><th class="num">PS3 Lain-lain</th><th class="num">PS4</th><th class="num">PS5</th><th class="num">Box PS4</th><th class="num">Total</th>' + (canDelete ? '<th>Aksi</th>' : '') + '</tr></thead><tbody>' +
          (garapRows || '<tr><td colspan="' + (canDelete ? 13 : 12) + '">' + kosong + '</td></tr>') +
        '</tbody></table></div></section>' +
      '<section class="card"><h2>' + A.ic('wallet') + 'Laporan pertanggungjawaban</h2><p class="card-sub">Pemasukan dan pengeluaran tercatat.</p><div class="table-wrap"><table><thead><tr><th>Tanggal</th><th>Keterangan</th><th>Kategori</th><th class="num">Masuk</th><th class="num">Keluar</th>' + (canDelete ? '<th>Aksi</th>' : '') + '</tr></thead><tbody>' +
          (financeRows || '<tr><td colspan="' + (canDelete ? 6 : 5) + '">' + kosong + '</td></tr>') +
          '<tr><td colspan="3"><strong>Total</strong></td><td class="num"><strong>' + A.rp(income) +
          '</strong></td><td class="num"><strong>' + A.rp(expense) + '</strong></td>' + (canDelete ? '<td></td>' : '') + '</tr>' +
        '</tbody></table></div></section>';
  };
})();
