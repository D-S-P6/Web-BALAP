(function () {
  window.BALAPPages = window.BALAPPages || {};
  window.BALAPPages.dashboard = function () {
    const A = window.BALAPApp;
    const rows = A.psRows();
    const hasSales = A.totalPenjualan() > 0;
    const best = hasSales ? rows[0] : null;
    const finance = A.getServerFinance();
    const qrisTotal = finance
      ? A.sum(finance.filter(row => row.category === 'donasi').map(row => row.income))
      : 0;
    const series = [{ name: 'Penjualan', color: '#C5162E', values: rows.map(row => row.nilai) }];
    const news = A.semuaBerita();
    return '<section class="card welcome"><div><h2>Selamat datang di BALAP, <em>Panitia</em>!</h2><p>Ringkasan bazar tahun ' + A.D.tahunIni + '. Pantau stok karung, pendapatan, dan kas di sini.</p></div><a class="btn yellow" href="#/berita">' + A.ic('news', 18) + 'Tulis berita</a></section>' +
      A.bannerHtml() +
      '<section class="grid g4">' +
        A.stat('Total karung terisi', A.totalKarung(), 'box', '#4A141B', 'Karung Pit Stop yang telah dihitung') +
        A.stat('Pendapatan ' + A.D.tahunIni, A.rp(A.totalPendapatan()), 'chart', '#C5162E', 'Pemasukan tercatat') +
        A.stat('Saldo kas', A.rp(A.saldoKas()), 'wallet', '#8E2836', 'Setelah operasional dan penyaluran') +
        A.stat('Dana disalurkan', A.rp(A.totalPenyaluran()), 'heart', '#DFA43A') +
      '</section>' +
      '<section class="grid g3">' +
        A.statV('Pit Stop terlaris', best ? best.ket + ' (' + best.judul.match(/\((.*)\)/)[1] + ')' : 'Belum ada data', best ? best.warna : '#8E2836', best ? A.rp(best.nilai) : '') +
        A.statV('Donasi tercatat', A.rp(qrisTotal), '#8A3A42') +
        A.statV('Pertanyaan baru', '<span id="dashUnread">' + A.unread('panitia') + '</span>', '#C5162E', 'Dari pengunjung') +
      '</section>' +
      '<section class="grid g2"><div class="card"><h2>' + A.ic('trophy') + 'Pit Stop berdasarkan pendapatan</h2>' + (hasSales ? A.rankRows(rows, rows[0].nilai) : '<p class="empty">Belum ada data penjualan.</p>') + '</div>' +
      '<div class="card"><h2>' + A.ic('chart') + 'Pendapatan per Pit Stop</h2>' + (hasSales ? A.legend(series) + A.barChart(A.psKode, series, 'Pendapatan per Pit Stop') : '<p class="empty">Belum ada data penjualan.</p>') + '</div></section>' +
      '<section class="card"><h2>' + A.ic('news') + 'Berita terbaru</h2>' + A.beritaList(news.slice(0, 3)) + '</section>';
  };
})();
