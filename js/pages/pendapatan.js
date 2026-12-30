(function () {
  window.BALAPPages = window.BALAPPages || {};
  window.BALAPPages.pendapatan = function () {
    const A = window.BALAPApp;
    const canEdit = A.getSessionRole() === 'admin' && !A.isLocalPreview();
    const annual = A.getServerAnnualIncome() || [];
    const labels = annual.map(item => String(item.year));
    const series = [{ name: 'Pendapatan', color: '#4A141B', values: annual.map(item => item.amount) }];
    const rows = A.psKode.map(k => ({ k, t: A.penjualanPS(k) }));
    const finance = A.getServerFinance();
    const donationTotal = finance
      ? A.sum(finance.filter(row => row.category === 'donasi').map(row => row.income))
      : 0;
    const incomeRows = annual.map(item =>
      '<tr><td>' + item.year + '</td><td class="num">' + A.rp(item.amount) + '</td>' +
      (canEdit ? '<td><button class="btn ghost sm danger" data-action="delete-record" data-kind="annual-income" data-id="' + item.year + '">Hapus</button></td>' : '') + '</tr>'
    ).join('');
    const annualForm = canEdit
      ? '<section class="card"><h2>' + A.ic('plus') + 'Isi pendapatan tahunan</h2><p class="card-sub">Masukkan satu jumlah per tahun. Menyimpan tahun yang sama akan memperbarui angkanya.</p><form class="form" id="annualIncomeForm"><div class="field"><label for="annualIncomeYear">Tahun</label><input id="annualIncomeYear" type="number" min="2000" max="2100" step="1" required></div><div class="field"><label for="annualIncomeAmount">Jumlah pendapatan (Rp)</label><input id="annualIncomeAmount" type="number" min="0" step="1" required></div><button class="btn" type="submit">Simpan pendapatan</button></form></section>'
      : '';
    const chart = annual.length
      ? A.barChart(labels, series, 'Pendapatan bazar tahunan')
      : '<p class="empty">' + (A.getServerAnnualIncome() === null && !A.isLocalPreview() ? 'Memuat pendapatan tahunan...' : 'Belum ada data pendapatan tahunan.') + '</p>';
    return '<section class="grid g4">' + A.stat('Total pendapatan ' + A.D.tahunIni, A.rp(A.totalPendapatan()), 'chart', '#C5162E', 'Pemasukan tercatat') + A.stat('Penjualan lima PS', A.rp(A.totalPenjualan()), 'box', '#4A141B') + A.stat('Donasi tercatat', A.rp(donationTotal), 'qr', '#8A3A42') + A.stat('Rata-rata per PS', A.rp(Math.round(A.totalPenjualan() / A.psKode.length)), 'flag', '#8E2836') + '</section>' +
      annualForm +
      '<section class="card"><h2>' + A.ic('chart') + 'Pendapatan tahunan</h2>' + chart + '</section>' +
      '<section class="card"><h2>' + A.ic('receipt') + 'Data pendapatan tahunan</h2><div class="table-wrap"><table><thead><tr><th>Tahun</th><th class="num">Pendapatan</th>' + (canEdit ? '<th>Aksi</th>' : '') + '</tr></thead><tbody>' +
      (incomeRows || '<tr><td colspan="' + (canEdit ? 3 : 2) + '"><span class="empty">Belum ada catatan pendapatan.</span></td></tr>') + '</tbody></table></div></section>' +
      '<section class="card"><h2>' + A.ic('flag') + 'Pendapatan per Pit Stop</h2>' + (A.totalPenjualan()
        ? '<div class="table-wrap"><table><thead><tr><th>Pit Stop</th><th class="num">Total</th></tr></thead><tbody>' +
          rows.map(r => '<tr><td><strong>' + A.esc(r.k) + '</strong> ' + A.esc(A.psMap[r.k].isi) + '</td><td class="num">' + A.rp(r.t) + '</td></tr>').join('') +
          '<tr><td><strong>Jumlah</strong></td><td class="num"><strong>' + A.rp(A.totalPenjualan()) + '</strong></td></tr></tbody></table></div>'
        : '<p class="empty">Belum ada data penjualan.</p>') + '</section>';
  };
})();
