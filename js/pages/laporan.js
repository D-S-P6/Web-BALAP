(function () {
  window.BALAPPages = window.BALAPPages || {};
  window.BALAPPages.laporan = function () {
    const A = window.BALAPApp;
    const pilihan = A.getLapPilih();
    const settings = A.settingsLoad();
    const signatoryForm = A.getSessionRole() === 'admin' && !A.isLocalPreview()
      ? '<section class="card"><h2>' + A.ic('user') + 'Nama penandatangan</h2><form class="form" id="reportSignatoriesForm"><div class="field"><label for="reportTreasurer">Nama bendahara</label><input id="reportTreasurer" maxlength="200" value="' + A.esc(settings.bendahara || '') + '" required></div><div class="field"><label for="reportChair">Nama ketua panitia</label><input id="reportChair" maxlength="200" value="' + A.esc(settings.ketuaPanitia || '') + '" required></div><button class="btn" type="submit">Simpan nama</button></form></section>'
      : '';
    return signatoryForm + '<section class="card"><h2>' + A.ic('file') + 'Unduh laporan</h2><p class="card-sub">Pilih laporan, lalu unduh sebagai PDF atau Word.</p><div class="tabs" style="margin-bottom:16px">' +
      A.LAP.map(l => '<button class="tab" data-action="lap-pilih" data-r="' + l[0] + '" aria-pressed="' + (l[0] === pilihan) + '">' + l[1] + '</button>').join('') +
      '</div><div class="form"><button class="btn" data-action="lap-pdf">' + A.ic('download', 18) + 'Unduh PDF</button><button class="btn ghost" data-action="lap-doc">' + A.ic('download', 18) + 'Unduh Word</button></div></section>' +
      '<section class="card"><h2>' + A.ic('receipt') + 'Pratinjau</h2><div class="paper">' + A.laporanHtml(pilihan, true) + '</div></section>';
  };
})();
