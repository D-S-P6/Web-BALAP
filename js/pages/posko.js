(function () {
  window.BALAPPages = window.BALAPPages || {};
  window.BALAPPages.posko = function () {
    const A = window.BALAPApp;
    const s = A.settingsLoad();
    const info = [
      ['Alamat', s.alamat || A.D.posko.alamat],
      ['Jam buka', s.jam || A.D.posko.jam],
      ['Hubungi', s.cp || A.D.posko.kontak],
      ['WhatsApp', s.wa || A.D.posko.wa]
    ].filter(item => item[1]);
    const adminForm = A.getSessionRole() === 'admin' && !A.isLocalPreview()
      ? '<section class="card"><h2>' + A.ic('plus') + 'Ubah informasi posko</h2><form class="form" id="poskoForm"><div class="field"><label for="poskoName">Nama posko</label><input id="poskoName" maxlength="200" value="' + A.esc(s.posko || A.D.posko.nama) + '" required></div><div class="field" style="flex:1 1 100%"><label for="poskoAddress">Alamat</label><input id="poskoAddress" maxlength="500" value="' + A.esc(s.alamat || A.D.posko.alamat) + '" required></div><div class="field"><label for="poskoHours">Hari dan jam buka</label><input id="poskoHours" maxlength="200" value="' + A.esc(s.jam || A.D.posko.jam) + '" required></div><div class="field"><label for="poskoContact">Nama penanggung jawab</label><input id="poskoContact" maxlength="200" value="' + A.esc(s.cp || A.D.posko.kontak) + '" required></div><div class="field"><label for="poskoPhone">WhatsApp</label><input id="poskoPhone" maxlength="50" value="' + A.esc(s.wa || A.D.posko.wa) + '" required></div><button class="btn" type="submit">Simpan posko</button></form></section>'
      : '';
    return '<section class="grid g2"><div class="card"><h2>' + A.ic('pin') + A.esc(s.posko || A.D.posko.nama || 'Posko BALAP') + '</h2>' + (info.length ? '<dl class="kv">' + info.map(item => '<dt>' + item[0] + '</dt><dd>' + A.esc(item[1]) + '</dd>').join('') + '</dl>' : '<p class="empty">Informasi posko belum diisi.</p>') + '</div>' +
      '<div class="card"><h2>' + A.ic('box') + 'Cara kirim barang</h2><ol class="steps"><li><span>Pilih barang yang masih layak pakai.</span></li><li><span>Hubungi penanggung jawab posko.</span></li><li><span>Antar barang ke posko BALAP.</span></li><li><span>Panitia memasukkan barang ke karung Pit Stop.</span></li></ol></div></section>' + adminForm;
  };
})();
