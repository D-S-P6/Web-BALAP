(function () {
  window.BALAPPages = window.BALAPPages || {};
  window.BALAPPages.kontak = function () {
    const A = window.BALAPApp;
    const settings = A.settingsLoad();
    const contacts = (Array.isArray(settings.contacts) ? settings.contacts : A.D.kontak)
      .map((item, index) => Object.assign({ id: 'contact-' + index }, item));
    const canEdit = A.getSessionRole() === 'admin' && !A.isLocalPreview();
    const cards = contacts.map((contact, index) =>
      '<div style="display:grid;gap:12px"><div class="card person" style="box-shadow:none;border:1px solid var(--line)"><div class="avatar">' + A.ic('user', 24) + '</div><div><small>' + A.esc(contact.peran) + '</small><strong>' + A.esc(contact.nama) + '</strong><p>' + A.esc(contact.wa) + '</p></div></div>' +
      (canEdit
        ? '<div class="card"><form class="form" id="contactEditForm" data-contact-id="' + A.esc(contact.id) + '"><div class="field"><label for="contact-role-' + index + '">Peran</label><input id="contact-role-' + index + '" name="contactRole" maxlength="100" value="' + A.esc(contact.peran) + '" required></div><div class="field"><label for="contact-name-' + index + '">Nama</label><input id="contact-name-' + index + '" name="contactName" maxlength="200" value="' + A.esc(contact.nama) + '" required></div><div class="field"><label for="contact-wa-' + index + '">WhatsApp</label><input id="contact-wa-' + index + '" name="contactWa" maxlength="50" value="' + A.esc(contact.wa) + '" required></div><button class="btn ghost sm" type="submit">Simpan perubahan</button><button class="btn ghost sm danger" type="button" data-action="delete-contact" data-id="' + A.esc(contact.id) + '">Hapus kontak</button></form></div>'
        : '') + '</div>'
    ).join('');
    const addForm = canEdit
      ? '<section class="card"><h2>' + A.ic('plus') + 'Tambah kontak person</h2><form class="form" id="contactAddForm"><div class="field"><label for="contact-new-role">Peran</label><input id="contact-new-role" name="contactRole" maxlength="100" required></div><div class="field"><label for="contact-new-name">Nama</label><input id="contact-new-name" name="contactName" maxlength="200" required></div><div class="field"><label for="contact-new-wa">WhatsApp</label><input id="contact-new-wa" name="contactWa" maxlength="50" required></div><button class="btn" type="submit">Tambah kontak</button></form></section>'
      : '';
    return '<section class="card"><h2>' + A.ic('phone') + 'Kontak person</h2><p class="card-sub">Hubungi panitia sesuai keperluan.</p>' + (cards ? '<div class="grid g3">' + cards + '</div>' : '<p class="empty">Belum ada kontak person.</p>') + '</section>' + addForm;
  };
})();
