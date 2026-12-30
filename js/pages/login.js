(function () {
  window.BALAPPages = window.BALAPPages || {};
  window.BALAPPages.login = function () {
    const A = window.BALAPApp;
    const setup = A.isSetupRequired();
    const invitePending = A.isInvitePending();
    const preview = A.canUseLocalPreview();
    const loginForm = '<form class="form" id="loginForm">' +
      '<div class="field" style="flex-basis:100%"><label for="loginEmail">Email</label><input id="loginEmail" type="email" autocomplete="email" maxlength="254" required></div>' +
      (setup ? '<div class="field" style="flex-basis:100%"><label for="loginUsername">Username admin</label><input id="loginUsername" autocomplete="username" minlength="3" maxlength="50" pattern="[a-z0-9_\\-]{3,50}" required></div>' : '') +
      (!setup ? '<div class="field" style="flex-basis:100%"><label for="loginPass">Kata sandi</label><input id="loginPass" type="password" autocomplete="current-password" required></div>' : '') +
      (setup ? '<div class="field" style="flex-basis:100%"><label for="loginSetupSecret">Kunci pembuatan admin awal</label><input id="loginSetupSecret" type="password" autocomplete="off" required></div>' : '') +
      '<button class="btn" type="submit">' + (setup ? 'Kirim undangan admin' : 'Masuk') + '</button></form>';
    const invitationForm = '<form class="form" id="invitePasswordForm">' +
      '<p class="card-sub">Undangan untuk <strong>' + A.esc(A.getPendingInviteUsername() || 'akun panitia') + '</strong> terverifikasi. Buat kata sandi untuk mengaktifkan akun.</p>' +
      '<div class="field" style="flex-basis:100%"><label for="invitePassword">Kata sandi baru</label><input id="invitePassword" type="password" minlength="8" autocomplete="new-password" required></div>' +
      '<div class="field" style="flex-basis:100%"><label for="invitePasswordConfirm">Ulangi kata sandi</label><input id="invitePasswordConfirm" type="password" minlength="8" autocomplete="new-password" required></div>' +
      '<button class="btn" type="submit">Aktifkan akun</button></form>';
    const content = invitePending ? invitationForm : (A.isFilePreview() ? '' : loginForm);
    const heading = invitePending ? 'Aktifkan akun panitia' : (setup ? 'Undang admin pertama' : 'Masuk dashboard internal');
    const description = invitePending
      ? 'Buat kata sandi untuk menyelesaikan undangan.'
      : (setup
        ? 'Undangan admin pertama akan dikirim ke email. Siapkan SMTP dan URL pengalihan Supabase terlebih dahulu.'
        : 'Gunakan email yang telah diundang dan diverifikasi.');
    return '<section class="card" style="max-width:520px;margin:auto;width:100%"><h2>' + A.ic('user') + (A.isFilePreview() ? 'Pratinjau panitia lokal' : heading) + '</h2><p class="card-sub">' +
      (A.isFilePreview() ? 'Mode pratinjau hanya untuk melihat halaman dan tidak menyimpan perubahan.' : description) + '</p>' +
      content +
      (preview ? '<div class="preview-access"><p>Mode sementara ini hanya tersedia di komputer lokal, tidak memeriksa kata sandi, dan tidak menyimpan perubahan ke server.</p><button class="btn ghost" type="button" data-action="local-preview">Masuk pratinjau Panitia</button></div>' : '') +
      '</section>';
  };
})();
