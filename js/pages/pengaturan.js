(function () {
  window.BALAPPages = window.BALAPPages || {};
  window.BALAPPages.pengaturan = function () {
    const A = window.BALAPApp;
    if (A.getSessionRole() !== 'admin') return '<section class="card"><h2>' + A.ic('x') + 'Akses ditolak</h2><p>Hanya akun admin yang dapat mengubah pengaturan website.</p></section>';
    const s = A.settingsLoad();
    const users = A.getServerUsers() || [];
    const logo = s.logo || 'assets/images/logo.jpg';
    const pitstops = A.D.pitstops.map(defaultPitStop => {
      const saved = Array.isArray(s.pitstops) && s.pitstops.find(item => item.kode === defaultPitStop.kode);
      return Object.assign({}, defaultPitStop, saved || {});
    });
    const imageSetting = (key, title, source, accept) => {
      const previewId = key.toLowerCase() + 'Preview';
      return '<div class="image-setting"><div class="image-setting-head"><strong>' + title + '</strong><small>Maks. 1 MB</small></div>' +
        (source
          ? '<img id="' + previewId + '" src="' + A.esc(source) + '" alt="Pratinjau ' + title + '">'
          : '<img id="' + previewId + '" alt="Pratinjau ' + title + '" hidden>') +
        '<input id="s' + key + 'File" type="file" accept="' + accept + '"><input id="s' + key + '" type="hidden" value="' + A.esc(key === 'Logo' ? logo : source || '') + '">' +
        '<button class="btn ghost sm" type="button" data-action="clear-site-image" data-image="' + key + '">Hapus gambar</button></div>';
    };
    const pitstopFields = pitstops.map(p =>
      '<div class="card"><h3>' + A.esc(p.kode) + '</h3><div class="form">' +
      '<div class="field"><label for="sPitName-' + p.kode + '">Nama Pit Stop</label><input id="sPitName-' + p.kode + '" maxlength="100" value="' + A.esc(p.nama) + '"></div>' +
      '<div class="field"><label for="sPitCategory-' + p.kode + '">Kategori</label><input id="sPitCategory-' + p.kode + '" maxlength="200" value="' + A.esc(p.isi) + '"></div>' +
      '<div class="field" style="flex-basis:100%"><label for="sPitDescription-' + p.kode + '">Keterangan</label><textarea id="sPitDescription-' + p.kode + '" maxlength="1000">' + A.esc(p.deskripsi || '') + '</textarea></div>' +
      '</div></div>'
    ).join('');
    return '<section class="card"><h2>' + A.ic('plus') + 'Informasi website</h2><p class="card-sub">Admin dapat mengisi dan mengubah informasi yang ditampilkan kepada pengunjung.</p><form id="settingsForm">' +
      '<div class="image-settings">' +
        imageSetting('Logo', 'Logo', logo, 'image/jpeg,image/png,image/webp,image/svg+xml') +
        imageSetting('Banner', 'Banner', s.banner || '', 'image/jpeg,image/png,image/webp') +
        imageSetting('Qris', 'QRIS', s.qris || '', 'image/jpeg,image/png,image/webp') +
      '</div>' +
      '<section class="card"><h2>Organisasi dan acara</h2><div class="form">' +
        '<div class="field"><label for="sOrganisasi">Nama organisasi</label><input id="sOrganisasi" maxlength="200" value="' + A.esc(s.organisasi || A.D.organisasi) + '"></div>' +
        '<div class="field"><label for="sSlogan">Slogan</label><input id="sSlogan" maxlength="300" value="' + A.esc(s.slogan || A.D.slogan) + '"></div>' +
        '<div class="field"><label for="sTanggalAcara">Tanggal acara</label><input id="sTanggalAcara" maxlength="200" value="' + A.esc(s.tanggalAcara || A.D.info.tanggal) + '"></div>' +
        '<div class="field"><label for="sJamAcara">Jam acara</label><input id="sJamAcara" maxlength="200" value="' + A.esc(s.jamAcara || A.D.info.jam) + '"></div>' +
        '<div class="field" style="flex-basis:100%"><label for="sLokasiAcara">Lokasi acara</label><input id="sLokasiAcara" maxlength="500" value="' + A.esc(s.lokasiAcara || A.D.info.lokasi) + '"></div>' +
      '</div></section>' +
      '<section class="card"><h2>Informasi posko</h2><div class="form">' +
        '<div class="field"><label for="sPosko">Nama posko</label><input id="sPosko" maxlength="200" value="' + A.esc(s.posko || A.D.posko.nama) + '"></div>' +
        '<div class="field" style="flex-basis:100%"><label for="sAlamat">Alamat posko</label><input id="sAlamat" maxlength="500" value="' + A.esc(s.alamat || A.D.posko.alamat) + '"></div>' +
        '<div class="field"><label for="sJam">Hari dan jam posko buka</label><input id="sJam" maxlength="200" value="' + A.esc(s.jam || A.D.posko.jam) + '"></div>' +
        '<div class="field"><label for="sCp">Kontak person posko</label><input id="sCp" maxlength="200" value="' + A.esc(s.cp || A.D.posko.kontak) + '"></div>' +
        '<div class="field"><label for="sWa">WhatsApp posko</label><input id="sWa" maxlength="50" value="' + A.esc(s.wa || A.D.posko.wa) + '"></div>' +
      '</div></section>' +
      '<section class="card"><h2>Informasi donasi</h2><div class="form">' +
        '<div class="field" style="flex-basis:100%"><label for="sDonasiInfo">Keterangan donasi</label><textarea id="sDonasiInfo" maxlength="1000">' + A.esc(s.donasiInfo || '') + '</textarea></div>' +
        '<div class="field"><label for="sBankName">Nama bank</label><input id="sBankName" maxlength="100" value="' + A.esc(s.namaBank || A.D.donasi.bank) + '"></div>' +
        '<div class="field"><label for="sBankAccount">Nomor rekening</label><input id="sBankAccount" maxlength="50" value="' + A.esc(s.nomorRekening || A.D.donasi.rekening) + '"></div>' +
        '<div class="field"><label for="sBankHolder">Atas nama</label><input id="sBankHolder" maxlength="150" value="' + A.esc(s.pemilikRekening || A.D.donasi.atasNama) + '"></div>' +
      '</div></section>' +
      '<section class="card"><h2>Informasi Pit Stop</h2><p class="card-sub">Nama, kategori, dan keterangan tampil pada halaman Pit Stop.</p><div class="grid g2">' + pitstopFields + '</div>' +
        '<div class="field" style="margin-top:16px"><label for="sKategoriPS4">Rincian kategori PS4 (satu kategori per baris)</label><textarea id="sKategoriPS4">' + A.esc((Array.isArray(s.kategoriPS4) ? s.kategoriPS4 : A.D.kategoriPS4).join('\n')) + '</textarea></div>' +
      '</section><button class="btn" type="submit">Simpan semua informasi</button></form></section>' +
      '<section class="card"><h2>' + A.ic('user') + 'Undang akun</h2><p class="card-sub">Email dipakai untuk undangan dan login. Username yang akan ditampilkan di aplikasi.</p>' +
      '<form class="form" id="userForm"><div class="field"><label for="uEmail">Email akun</label><input id="uEmail" type="email" maxlength="254" autocomplete="email" required></div>' +
      '<div class="field"><label for="uUsername">Username</label><input id="uUsername" autocomplete="off" minlength="3" maxlength="50" pattern="[a-z0-9_\\-]{3,50}" required></div>' +
      '<div class="field"><label for="uRole">Peran</label><select id="uRole"><option value="panitia">Panitia</option><option value="admin">Admin</option></select></div>' +
      '<button class="btn" type="submit">Kirim undangan</button></form><div class="table-wrap"><table><thead><tr><th>Username</th><th>Email</th><th>Peran</th><th>Status</th><th>Pengelolaan akun</th></tr></thead><tbody>' +
      (users.length ? users.map(u => {
        const hasUserId = typeof u.user_id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(u.user_id);
        const self = hasUserId && u.user_id === A.getSessionUserId();
        const roleControl = self
          ? '<span class="pill">Sesi saat ini</span>'
          : (hasUserId
            ? '<div class="role-control"><select data-user-role aria-label="Peran untuk ' + A.esc(u.username || 'akun') + '"><option value="panitia"' + (u.peran === 'panitia' ? ' selected' : '') + '>Panitia</option><option value="admin"' + (u.peran === 'admin' ? ' selected' : '') + '>Admin</option></select><button class="btn ghost sm" data-action="user-role-save" data-id="' + A.esc(u.user_id) + '">Simpan</button></div>'
            : '<span class="pill">Perbarui fungsi staff-access</span>');
        const usernameControl = hasUserId
          ? '<div class="role-control"><input data-user-username aria-label="Username" autocomplete="off" minlength="3" maxlength="50" pattern="[a-z0-9_\\-]{3,50}" value="' + A.esc(u.username || '') + '" required><button class="btn ghost sm" data-action="user-username-save" data-id="' + A.esc(u.user_id) + '">Simpan</button></div>'
          : A.esc(u.username || 'Username belum tersedia');
        return '<tr><td>' + usernameControl + '</td><td>' + A.esc(u.email || '') + '</td><td>' + A.esc(u.peran) + '</td><td>' + (u.menunggu ? 'Menunggu aktivasi' : (Number(u.aktif) ? 'Aktif' : 'Nonaktif')) + '</td><td>' + roleControl + '</td></tr>';
      }).join('') : '<tr><td colspan="5">Belum ada akun.</td></tr>') +
      '</tbody></table></div></section>' +
      '<section class="card"><h2>' + A.ic('download') + 'Database dan cadangan</h2><p class="card-sub">Ekspor JSON sebagai cadangan data.</p><button class="btn" data-action="backup-data">Ekspor data JSON</button> <button class="btn ghost" data-action="print-backup-guide">Panduan database</button></section>';
  };
})();
