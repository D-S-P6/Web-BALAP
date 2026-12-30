(function () {
  window.BALAPPages = window.BALAPPages || {};
  window.BALAPPages.beranda = function () {
    const A = window.BALAPApp;
    const s = A.settingsLoad();
    const logo = s.logo || 'assets/images/logo.jpg';
    const info = {
      tanggal: s.tanggalAcara || A.D.info.tanggal,
      jam: s.jamAcara || A.D.info.jam,
      lokasi: s.lokasiAcara || A.D.info.lokasi
    };
    const hasEventInfo = Boolean(info.tanggal || info.jam || info.lokasi);
    const pitstops = A.D.pitstops.map(defaultPitStop => {
      const saved = Array.isArray(s.pitstops) && s.pitstops.find(item => item.kode === defaultPitStop.kode);
      return Object.assign({}, defaultPitStop, saved || {});
    });
    return A.bannerHtml() +
      '<section class="card welcome"><div style="display:flex;align-items:center;gap:16px"><img class="welcome-logo" src="' + A.esc(logo) + '" alt="Logo BALAP" onerror="this.remove()"><div><h2>Selamat datang di <em>' + A.esc(s.organisasi || 'BALAP') + '</em></h2><p>' + A.esc(s.slogan || 'Informasi kegiatan akan muncul setelah diisi oleh panitia.') + '</p></div></div><a class="btn yellow" href="#/pitstop">' + A.ic('flag', 18) + 'Lihat Pit Stop</a></section>' +
      '<section class="grid g3"><div class="card"><h2>' + A.ic('pin') + 'Waktu dan lokasi</h2>' + (hasEventInfo ? '<dl class="kv"><dt>Tanggal</dt><dd>' + A.esc(info.tanggal) + '</dd><dt>Jam</dt><dd>' + A.esc(info.jam) + '</dd><dt>Lokasi</dt><dd>' + A.esc(info.lokasi) + '</dd></dl>' : '<p class="empty">Informasi acara belum diisi.</p>') + '</div>' +
      '<div class="card"><h2>' + A.ic('box') + 'Mau kirim barang?</h2><p>Antar barang layak pakai ke posko BALAP.</p><p style="margin-top:12px"><a class="btn ghost sm" href="#/posko">Info posko</a></p></div>' +
      '<div class="card"><h2>' + A.ic('qr') + 'Mau donasi?</h2><p>Informasi donasi tersedia di halaman Donasi.</p><p style="margin-top:12px"><a class="btn ghost sm" href="#/donasi">Donasi QRIS</a></p></div></section>' +
      '<section class="grid g4">' + pitstops.map(p => '<a class="card ps-card" href="#/pitstop"><div class="ps-top' + (p.kode === 'PS3' ? ' dark' : '') + '" style="--c:' + A.esc(p.warna) + '"><small>' + A.esc(p.nama) + '</small><strong>' + A.esc(p.kode) + '</strong></div><div class="ps-body"><h3>' + A.esc(p.isi) + '</h3></div></a>').join('') + '</section>' +
      '<section class="card"><h2>' + A.ic('news') + 'Berita dan pengumuman</h2>' + A.beritaList(A.semuaBerita().slice(0, 4)) + '</section>';
  };
})();
