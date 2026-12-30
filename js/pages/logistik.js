(function () {
  window.BALAPPages = window.BALAPPages || {};
  window.BALAPPages.logistik = function () {
    const A = window.BALAPApp;
    const settings = A.settingsLoad();
    const source = settings.logistik || A.D.logistik;
    const entries = Array.isArray(source.entries) ? source.entries : [];
    const canEdit = A.getSessionRole() === 'admin' && !A.isLocalPreview();
    const visibleEntries = entries.filter(entry =>
      [entry.hari, entry.tanggal, entry.kategori, entry.barang, entry.donatur].some(value => String(value || '').trim())
    );
    const groups = [];
    const groupMap = {};
    visibleEntries.forEach(entry => {
      const key = String(entry.hari || '') + '|' + String(entry.tanggal || '');
      if (!groupMap[key]) {
        groupMap[key] = { hari: entry.hari || '', tanggal: entry.tanggal || '', entries: [] };
        groups.push(groupMap[key]);
      }
      groupMap[key].entries.push(entry);
    });
    const publicDays = groups.length
      ? groups.map(day => '<section class="card"><h2>' + A.esc(day.hari) + (day.tanggal ? ' — ' + A.esc(day.tanggal) : '') + '</h2><div class="table-wrap"><table><thead><tr><th>Kategori</th><th>Logistik</th><th>Donatur</th></tr></thead><tbody>' +
        day.entries.map(entry => '<tr><td>' + A.esc(entry.kategori || '') + '</td><td>' + A.esc(entry.barang || '') + '</td><td>' + A.esc(entry.donatur || '') + '</td></tr>').join('') +
        '</tbody></table></div></section>').join('')
      : '<section class="card"><p class="empty">Informasi donatur logistik belum diisi.</p></section>';
    const editorRows = entries.map(entry => '<tr data-logistics-row>' +
      '<td><input aria-label="Hari" data-field="hari" maxlength="100" value="' + A.esc(entry.hari || '') + '"></td>' +
      '<td><input aria-label="Tanggal" data-field="tanggal" maxlength="150" value="' + A.esc(entry.tanggal || '') + '"></td>' +
      '<td><input aria-label="Kategori" data-field="kategori" maxlength="100" value="' + A.esc(entry.kategori || '') + '"></td>' +
      '<td><input aria-label="Logistik" data-field="barang" maxlength="300" value="' + A.esc(entry.barang || '') + '"></td>' +
      '<td><input aria-label="Donatur" data-field="donatur" maxlength="200" value="' + A.esc(entry.donatur || '') + '"></td>' +
      '<td><button class="btn ghost sm danger" type="button" data-action="logistik-remove-row">Hapus</button></td></tr>'
    ).join('');
    const adminEditor = canEdit
      ? '<section class="card"><h2>' + A.ic('user') + 'Edit informasi donatur logistik</h2><p class="card-sub">Ubah judul, periode, daftar logistik, atau tambahkan baris baru. Perubahan akan tampil untuk pengunjung.</p>' +
        '<form id="logistikForm"><div class="form"><div class="field" style="flex:1 1 300px"><label for="logistikTitle">Judul halaman</label><input id="logistikTitle" maxlength="200" value="' + A.esc(source.title || '') + '"></div>' +
        '<div class="field" style="flex:1 1 300px"><label for="logistikPeriod">Periode</label><input id="logistikPeriod" maxlength="200" value="' + A.esc(source.periode || '') + '"></div></div>' +
        '<div class="table-wrap"><table><thead><tr><th>Hari</th><th>Tanggal</th><th>Kategori</th><th>Logistik</th><th>Donatur</th><th>Aksi</th></tr></thead><tbody id="logistikRows">' + editorRows + '</tbody></table></div>' +
        '<div class="form" style="margin-top:16px"><button class="btn ghost" type="button" data-action="logistik-add-row">' + A.ic('plus', 18) + 'Tambah baris</button><button class="btn" type="submit">Simpan informasi</button></div></form></section>'
      : '';
    return '<section class="card welcome"><div><h2>' + A.esc(source.title || 'Donatur Logistik BALAP') + '</h2><p>' + A.esc(source.periode || 'Periode belum diisi.') + '</p></div></section>' +
      publicDays + adminEditor;
  };
})();
