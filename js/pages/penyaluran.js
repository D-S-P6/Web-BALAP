(function () {
  window.BALAPPages = window.BALAPPages || {};
  window.BALAPPages.penyaluran = function () {
    const A = window.BALAPApp;
    const canDelete = !A.isLocalPreview() && ['admin', 'panitia'].includes(A.getSessionRole());
    const finance = A.getServerFinance();
    const records = A.getServerDistributions();
    const pend = finance ? A.sum(finance.map(r => r.income)) : A.totalPendapatan();
    const ops = finance ? A.sum(finance.map(r => r.expense)) : A.totalOperasional();
    const sal = records ? A.sum(records.map(r => r.amount)) : A.totalPenyaluran();
    const sisa = pend - ops - sal;
    const expenses = finance
      ? finance.filter(r => r.expense > 0).map(r => ({ id: r.id, source: r.source, createdBy: r.createdBy, tgl: r.date, ket: r.description, jumlah: r.expense }))
      : A.D.operasional.map(row => ({ tgl: row.tgl, ket: row.ket, jumlah: row.jumlah }));
    const expenseForm = A.getRole() === 'panitia' && !A.isLocalPreview()
      ? '<section class="card"><h2>' + A.ic('plus') + 'Catat biaya kegiatan</h2><form class="form" id="activityExpenseForm"><div class="field"><label for="activityExpenseDate">Tanggal</label><input id="activityExpenseDate" type="date" required></div><div class="field"><label for="activityExpenseAmount">Jumlah (Rp)</label><input id="activityExpenseAmount" type="number" min="1" step="1" required></div><div class="field" style="flex:1 1 280px"><label for="activityExpenseDescription">Keterangan biaya</label><input id="activityExpenseDescription" maxlength="1000" required></div><button class="btn" type="submit">Simpan biaya</button></form></section>'
      : '';
    const distributions = records || A.D.penyaluran.map(p => ({
      recipient: p.penerima,
      amount: p.jumlah,
      description: p.ket,
      color: p.warna,
      date: ''
    }));
    return '<section class="card"><h2>' + A.ic('heart') + 'Uang hasil bazar dipakai untuk apa</h2><p class="card-sub">' + (finance ? 'Ringkasan dari catatan keuangan.' : 'Data keuangan belum tersedia.') + '</p>' +
      '<div class="stack"><i style="--c:#DFA43A;width:' + A.pct(sal, pend) + '%"></i><i style="--c:#4A141B;width:' + A.pct(ops, pend) + '%"></i><i style="--c:#8E2836;width:' + (100 - A.pct(sal, pend) - A.pct(ops, pend)) + '%"></i></div></section>' +
      (A.getRole() === 'panitia' ? '<section class="card"><h2>' + A.ic('plus') + 'Catat penyaluran dana</h2><form class="form" id="distributionForm"><div class="field"><label for="pPenerima">Penerima</label><input id="pPenerima" maxlength="200" required></div><div class="field"><label for="pTanggal">Tanggal</label><input id="pTanggal" type="date"></div><div class="field"><label for="pJumlah">Jumlah</label><input id="pJumlah" type="number" min="1" required></div><div class="field" style="flex:1 1 280px"><label for="pKet">Keterangan</label><input id="pKet" maxlength="1000"></div><button class="btn" type="submit">Simpan penyaluran</button></form></section>' : '') +
      expenseForm +
      '<section class="grid g2"><div class="card"><h2>' + A.ic('heart') + 'Penerima dana</h2>' + (distributions.length ? '<div class="table-wrap"><table><thead><tr><th>Penerima</th><th>Tanggal</th><th>Keterangan</th><th class="num">Jumlah</th>' + (canDelete ? '<th>Aksi</th>' : '') + '</tr></thead><tbody>' + distributions.map(p => '<tr><td>' + A.esc(p.recipient) + '</td><td>' + A.esc(p.date || '') + '</td><td>' + A.esc(p.description || '') + '</td><td class="num">' + A.rp(p.amount) + '</td>' + (canDelete ? '<td>' + (p.id && A.canDeleteRecord(p.createdBy) ? '<button class="btn ghost sm danger" data-action="delete-record" data-kind="distribution" data-id="' + A.esc(p.id) + '">Hapus</button>' : '') + '</td>' : '') + '</tr>').join('') + '</tbody></table></div>' : '<p class="empty">Belum ada data penyaluran.</p>') + '</div>' +
      '<div class="card"><h2>' + A.ic('receipt') + 'Biaya kegiatan</h2><div class="table-wrap"><table><thead><tr><th>Waktu</th><th>Keterangan</th><th class="num">Jumlah</th>' + (canDelete ? '<th>Aksi</th>' : '') + '</tr></thead><tbody>' + (expenses.length ? expenses.map(o => '<tr><td>' + A.esc(o.tgl) + '</td><td>' + A.esc(o.ket) + '</td><td class="num">' + A.rp(o.jumlah) + '</td>' + (canDelete ? '<td>' + (o.source === 'finance' && A.canDeleteRecord(o.createdBy) ? '<button class="btn ghost sm danger" data-action="delete-record" data-kind="finance" data-id="' + A.esc(o.id) + '">Hapus</button>' : '') + '</td>' : '') + '</tr>').join('') : '<tr><td colspan="' + (canDelete ? 4 : 3) + '">Belum ada biaya kegiatan.</td></tr>') + '<tr><td colspan="' + (canDelete ? 3 : 2) + '"><strong>Jumlah</strong></td><td class="num"><strong>' + A.rp(ops) + '</strong></td>' + (canDelete ? '<td></td>' : '') + '</tr></tbody></table></div></div></section>';
  };
})();
