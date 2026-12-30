(function () {
  window.BALAPPages = window.BALAPPages || {};
  window.BALAPPages.kegiatan = function () {
    const A = window.BALAPApp, rows = A.activities();
    return '<section class="card"><h2>' + A.ic('flag') + 'Riwayat kegiatan</h2><form class="form" id="activityForm"><div class="field"><label for="aTahun">Tahun</label><input id="aTahun" type="number" min="2000" max="2100" placeholder="Tahun kegiatan" required></div><div class="field" style="flex:1 1 280px"><label for="aNama">Nama kegiatan</label><input id="aNama" placeholder="Nama kegiatan" required></div><button class="btn" type="submit">Tambah kegiatan</button></form></section>' +
      '<section class="card"><h2>Daftar periode tersimpan</h2>' + (rows.length ? '<div class="table-wrap"><table><thead><tr><th>Tahun</th><th>Kegiatan</th><th>Status</th></tr></thead><tbody>' + rows.map(r => '<tr><td>' + A.esc(r.tahun) + '</td><td>' + A.esc(r.nama) + '</td><td><span class="pill g">' + A.esc(r.status) + '</span></td></tr>').join('') + '</tbody></table></div>' : '<p class="empty">Belum ada kegiatan tersimpan.</p>') + '</section>';
  };
})();
