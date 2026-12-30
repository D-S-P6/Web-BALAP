(function () {
  window.BALAPPages = window.BALAPPages || {};
  window.BALAPPages.donasi = function () {
    const A = window.BALAPApp, s = A.settingsLoad();
    const staff = Boolean(A.getSessionRole());
    const canDelete = !A.isLocalPreview() && ['admin', 'panitia'].includes(A.getSessionRole());
    const donations = A.getServerDonations();
    const bankDetails = [
      ['Atas nama', s.pemilikRekening || A.D.donasi.atasNama],
      ['Bank', s.namaBank || A.D.donasi.bank],
      ['No. rekening', s.nomorRekening || A.D.donasi.rekening]
    ].filter(item => item[1]);
    const rows = donations && donations.length
      ? '<div class="table-wrap"><table><thead><tr><th>Nama</th><th>WhatsApp</th><th>Barang</th><th>Jumlah</th><th>Catatan</th><th>Waktu</th>' + (canDelete ? '<th>Aksi</th>' : '') + '</tr></thead><tbody>' + donations.map(item =>
        '<tr><td><strong>' + A.esc(item.nama) + '</strong></td><td>' + A.esc(item.wa) + '</td><td>' + A.esc(item.barang) + '</td><td>' + A.esc(item.jumlah) + '</td><td>' + A.esc(item.alamat || '') + '</td><td>' + A.esc(item.waktu) + '</td>' +
        (canDelete ? '<td>' + (A.canDeleteRecord(item.createdBy) ? '<button class="btn ghost sm danger" data-action="delete-record" data-kind="donation" data-id="' + A.esc(item.id) + '">Hapus</button>' : '') + '</td>' : '') + '</tr>'
      ).join('') + '</tbody></table></div>'
      : '<p class="empty">' + (donations === null && staff
        ? (A.isLocalPreview() ? 'Daftar donasi tersedia setelah Supabase tersambung.' : 'Memuat pendaftaran donasi...')
        : 'Belum ada pendaftaran donasi barang.') + '</p>';
    return '<section class="grid g2"><div class="card"><h2>' + A.ic('qr') + 'Donasi lewat QRIS</h2>' +
      (s.qris
        ? '<div class="qris"><img src="' + A.esc(s.qris) + '" alt="QRIS BALAP" onerror="this.parentElement.textContent=\'QRIS belum diunggah.\'"></div>'
        : '<div class="qris">QRIS belum diunggah.</div>') + '</div>' +
      '<div class="card"><h2>' + A.ic('heart') + 'Informasi donasi</h2>' + (s.donasiInfo ? '<p>' + A.esc(s.donasiInfo) + '</p>' : '<p class="empty">Informasi donasi belum diisi.</p>') + '<p style="margin-top:12px"><a class="btn ghost sm" href="#/penyaluran">Lihat penyaluran dana</a></p><h2 style="margin-top:24px">' + A.ic('wallet') + 'Transfer bank</h2>' +
      (bankDetails.length
        ? '<dl class="kv">' + bankDetails.map(item => '<dt>' + item[0] + '</dt><dd>' + A.esc(item[1]) + '</dd>').join('') + '</dl>'
        : '<p class="empty">Informasi rekening belum diisi.</p>') + '</div></section>' +
      '<section class="card"><h2>' + A.ic('box') + 'Daftar donasi barang</h2><p class="card-sub">Isi formulir untuk mencatat donasi barang.</p><form class="form" id="donasiBarangForm"><div class="field"><label for="dNama">Nama donatur</label><input id="dNama" maxlength="200" required></div><div class="field"><label for="dWa">WhatsApp</label><input id="dWa" maxlength="50" required></div><div class="field"><label for="dBarang">Jenis barang</label><input id="dBarang" maxlength="500" required></div><div class="field"><label for="dJumlah">Jumlah perkiraan</label><input id="dJumlah" maxlength="100" required></div><div class="field" style="flex-basis:100%"><label for="dAlamat">Alamat / catatan</label><textarea id="dAlamat" maxlength="2000"></textarea></div><button class="btn" type="submit">Daftar donasi barang</button></form></section>' +
      (staff ? '<section class="card"><h2>' + A.ic('receipt') + 'Pendaftaran donasi barang masuk</h2>' + rows + '</section>' : '');
  };
})();
