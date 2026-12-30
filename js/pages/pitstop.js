(function () {
  window.BALAPPages = window.BALAPPages || {};
  window.BALAPPages.pitstop = function () {
    const A = window.BALAPApp;
    const settings = A.settingsLoad();
    const pitstops = A.D.pitstops.map(defaultPitStop => {
      const saved = Array.isArray(settings.pitstops) && settings.pitstops.find(item => item.kode === defaultPitStop.kode);
      return Object.assign({}, defaultPitStop, saved || {});
    });
    const categoriesPS4 = Array.isArray(settings.kategoriPS4) ? settings.kategoriPS4 : A.D.kategoriPS4;
    return '<section class="card welcome"><div><h2>Lima <em>Pit Stop</em></h2><p>Pilih Pit Stop untuk melihat informasi kategorinya.</p></div></section>' +
      '<section class="grid g4">' + pitstops.map(p => '<article class="card ps-card"><div class="ps-top' + (p.kode === 'PS3' ? ' dark' : '') + '" style="--c:' + A.esc(p.warna) + '"><small>' + A.esc(p.nama) + '</small><strong>' + A.esc(p.kode) + '</strong></div><div class="ps-body"><h3>' + A.esc(p.isi) + '</h3>' + (p.deskripsi ? '<p>' + A.esc(p.deskripsi) + '</p>' : '<p class="empty">Informasi belum diisi.</p>') + (p.kode === 'PS4' && categoriesPS4.length ? '<div class="chips">' + categoriesPS4.map(c => '<span class="chip">' + A.esc(c) + '</span>').join('') + '</div>' : '') + '</div></article>').join('') + '</section>';
  };
})();
