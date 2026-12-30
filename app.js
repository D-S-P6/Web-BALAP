/* BALAP dashboard - logika tampilan. */
(function () {
  'use strict';

  const D = BALAP;

  /* ---------- Util ---------- */
  const $ = (s, el) => (el || document).querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rp = n => 'Rp ' + Number(n).toLocaleString('id-ID');
  const sum = a => a.reduce((x, y) => x + y, 0);
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const jam = () => new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

  function store(key, val) {
    try {
      if (val === undefined) { const v = localStorage.getItem(key); return v ? JSON.parse(v) : null; }
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) { /* penyimpanan tidak tersedia, abaikan */ }
    return null;
  }

  /* ---------- Ikon ---------- */
  const PATHS = {
    home: 'M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6',
    dashboard: 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z',
    news: 'M4 4h13v16H6a2 2 0 0 1-2-2zM17 8h3v10a2 2 0 0 1-2 2M8 8h6M8 12h6M8 16h4',
    box: 'M21 8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8',
    chart: 'M3 3v18h18M7 15l4-4 3 3 5-6',
    wallet: 'M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 7l2-3h12v3M16 13h3',
    heart: 'M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z',
    pin: 'M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
    phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
    qr: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM20 14v3M14 20h3M20 20h1',
    chat: 'M4 5h16v11H9l-5 4z',
    flag: 'M5 21V4M5 4h12l-2 4 2 4H5',
    bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',
    menu: 'M4 6h16M4 12h16M4 18h16',
    x: 'M6 6l12 12M18 6L6 18',
    send: 'M4 12l16-8-6 16-3-7z',
    plus: 'M12 5v14M5 12h14',
    user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
    receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
    trophy: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H4v1a4 4 0 0 0 4 4M16 6h4v1a4 4 0 0 1-4 4M12 13v4M8 21h8M10 17h4',
    file: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h6M9 17h6',
    download: 'M12 3v12M7 10l5 5 5-5M4 21h16'
  };
  const ic = (name, size) => {
    const s = size || 20;
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (PATHS[name] || '') + '"/></svg>';
  };

  /* ---------- Perhitungan data ---------- */
  const psKode = D.pitstops.map(p => p.kode);
  const psMap = Object.fromEntries(D.pitstops.map(p => [p.kode, p]));
  let serverNews = null;
  let serverStock = null;
  let serverStockLoadState = 'idle';
  let serverStockHistory = null;
  let serverFinance = null;
  let serverDistributions = null;
  let serverDonations = null;
  let serverAnnualIncome = null;
  let serverSiteSettings = null;
  let serverUsers = null;
  let serverSales = null;
  let serverGarap = null;
  let sessionUserId = null;
  let setupRequired = false;
  let invitePending = false;
  let pendingInviteUsername = '';
  const penjualanPS = k => serverSales
    ? sum(serverSales.filter(row => row.code === k).map(row => Number(row.total) || 0))
    : sum(D.pendapatanPS[k] || []);
  const totalPenjualan = () => sum(psKode.map(penjualanPS));
  const totalPendapatan = () => serverFinance
    ? sum(serverFinance.map(row => Number(row.income) || 0))
    : totalPenjualan() + D.donasiQris;
  const totalOperasional = () => serverFinance
    ? sum(serverFinance.filter(row => row.category === 'operasional').map(row => Number(row.expense) || 0))
    : sum(D.operasional.map(row => Number(row.jumlah) || 0));
  const totalPenyaluran = () => serverDistributions
    ? sum(serverDistributions.map(row => Number(row.amount) || 0))
    : sum(D.penyaluran.map(row => Number(row.jumlah) || 0));
  const totalKarung = () => serverStock
    ? sum(serverStock.map(row => Number(row.incoming) || 0))
    : sum(psKode.map(k => Number(D.karung[k] && D.karung[k].masuk) || 0));
  const saldoKas = () => serverFinance
    ? sum(serverFinance.map(r => r.income - r.expense)) - totalPenyaluran()
    : D.saldoAwal + totalPendapatan() - totalOperasional() - totalPenyaluran();

  function buildKas() {
    const rows = [];
    const add = (tgl, ket, kat, masuk, keluar) => {
      if (Number(masuk) || Number(keluar)) rows.push({ tgl, ket, kat, masuk, keluar });
    };
    if (serverFinance) {
      let saldo = 0;
      serverFinance.forEach(r => {
        saldo += r.income - r.expense;
        rows.push({ id: r.id, source: r.source, createdBy: r.createdBy, tgl: r.date, ket: r.description, kat: r.category, masuk: r.income, keluar: r.expense, saldo });
      });
      return rows;
    }
    add('Persiapan', 'Saldo kas dari tahun lalu', 'Saldo awal', D.saldoAwal, 0);
    D.operasional.filter(o => o.tgl === 'Persiapan').forEach(o => add(o.tgl, o.ket, 'Operasional', 0, o.jumlah));
    [0, 1].forEach(h => {
      const tgl = 'Hari ' + (h + 1);
      psKode.forEach(k => add(tgl, 'Penjualan ' + k, 'Penjualan', D.pendapatanPS[k][h], 0));
      D.operasional.filter(o => o.tgl === tgl).forEach(o => add(o.tgl, o.ket, 'Operasional', 0, o.jumlah));
    });
    add('Hari 1 dan 2', 'Donasi lewat QRIS', 'Donasi', D.donasiQris, 0);
    D.penyaluran.forEach(p => add('Setelah bazar', 'Disalurkan ke ' + p.penerima, 'Penyaluran', 0, p.jumlah));
    const fin = financeLoad();
    fin.masuk.forEach(r => add(r.tanggal, r.ket, 'Pemasukan', Number(r.jumlah) || 0, 0));
    fin.keluar.forEach(r => add(r.tanggal, r.ket, 'Pengeluaran', 0, Number(r.jumlah) || 0));
    fin.penyaluran.forEach(r => add(r.tanggal, r.ket, 'Penyaluran', 0, Number(r.jumlah) || 0));
    let saldo = 0;
    rows.forEach(r => { saldo += r.masuk - r.keluar; r.saldo = saldo; });
    return rows;
  }

  /* ---------- Berita (bisa ditambah panitia) ---------- */
  function semuaBerita() {
    return serverNews || D.berita;
  }

  /* ---------- Grafik batang SVG ---------- */
  function niceMax(v) {
    if (!Number.isFinite(v) || v <= 0) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(v)));
    const n = v / p;
    const steps = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
    return (steps.find(s => n <= s) || 10) * p;
  }
  const fmtTick = (v, max) => (v === 0 ? '0' : max >= 1e6 ? String(+(v / 1e6).toFixed(1)).replace('.', ',') + ' jt' : v.toLocaleString('id-ID'));

  function barChart(labels, series, label) {
    const W = 640, H = 300, L = 56, R = 12, T = 14, B = 36;
    const max = niceMax(Math.max.apply(null, series.reduce((a, s) => a.concat(s.values), [])));
    const ticks = 5;
    const ph = H - T - B;
    const gw = (W - L - R) / labels.length;
    const bw = Math.min(46, (gw * 0.7) / series.length);
    let g = '';
    for (let i = 0; i <= ticks; i++) {
      const y = T + ph * (1 - i / ticks);
      g += '<line class="grid-line" x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '"/>';
      g += '<text class="ax" x="' + (L - 8) + '" y="' + (y + 4) + '" text-anchor="end">' + fmtTick((max * i) / ticks, max) + '</text>';
    }
    labels.forEach((lb, i) => {
      const cx = L + gw * i + gw / 2;
      g += '<text class="ax" x="' + cx + '" y="' + (H - 12) + '" text-anchor="middle">' + esc(lb) + '</text>';
      series.forEach((s, j) => {
        const v = s.values[i];
        const h = (v / max) * ph;
        const x = cx - (bw * series.length) / 2 + bw * j;
        const color = s.colors ? s.colors[i] : s.color;
        g += '<rect x="' + x + '" y="' + (T + ph - h) + '" width="' + (bw - 3) + '" height="' + h + '" rx="3" fill="' + color + '"><title>' + esc(lb + ' - ' + s.name + ': ' + rp(v)) + '</title></rect>';
      });
    });
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(label) + '">' + g + '</svg>';
  }
  const legend = series => '<div class="legend">' + series.map(s => '<span><i style="--c:' + s.color + '"></i>' + esc(s.name) + '</span>').join('') + '</div>';

  /* ---------- Potongan tampilan ---------- */
  const stat = (label, value, icon, color, note) =>
    '<div class="card stat" style="--c:' + color + '"><div class="stat-icon">' + ic(icon, 24) + '</div><div><div class="stat-label">' + label + '</div><div class="stat-value">' + value + '</div>' + (note ? '<div class="stat-note">' + note + '</div>' : '') + '</div></div>';
  const statV = (label, value, color, note) =>
    '<div class="card stat v" style="--c:' + color + '"><div class="stat-value">' + value + '</div><div class="stat-label">' + label + '</div>' + (note ? '<div class="stat-note">' + note + '</div>' : '') + '</div>';

  const bannerHtml = () => {
    const banner = settingsLoad().banner;
    return '<div class="banner' + (banner ? '' : ' empty') + '" id="banner">' +
      (banner ? '<img src="' + esc(banner) + '" alt="Banner BALAP" onerror="this.parentElement.classList.add(\'empty\');this.remove()">' : '') +
      '<div class="banner-empty"><strong>BALAP</strong><small>Banner belum diunggah.</small></div></div>';
  };

  const beritaList = list => list.length ? '<div class="news">' + list.map(b =>
    '<article class="news-item"><div class="news-meta"><span class="pill ' + (b.label === 'Penting' ? 'r' : b.label === 'Pengumuman' ? 'y' : 'b') + '">' + esc(b.label) + '</span><span>' + esc(b.tanggal) + '</span></div><h3>' + esc(b.judul) + '</h3><p>' + esc(b.isi) + '</p>' +
    (canDeleteRecord(b.createdBy) && typeof b.id === 'string' ? '<div class="record-actions"><button class="btn ghost sm danger" data-action="delete-record" data-kind="news" data-id="' + esc(b.id) + '">Hapus berita</button></div>' : '') + '</article>').join('') + '</div>' : '<p class="empty">Belum ada berita.</p>';

  const rankRows = (rows, max) => '<div class="rank">' + rows.map((r, i) =>
    '<div class="rank-row"><div class="rank-no' + (r.dark ? ' dark-text' : '') + '" style="--c:' + r.warna + '">' + (i + 1) + '</div><div class="rank-main"><strong>' + esc(r.judul) + '</strong><small>' + esc(r.ket) + '</small></div><div class="rank-val">' + rp(r.nilai) + '</div><div class="bar rank-bar" style="--c:' + r.warna + '"><i style="width:' + pct(r.nilai, max) + '%"></i></div></div>').join('') + '</div>';

  const psRows = () => psKode.map(k => ({
    judul: psMap[k].nama + ' (' + k + ')',
    ket: psMap[k].isi,
    nilai: penjualanPS(k),
    warna: psMap[k].warna,
    dark: k === 'PS3'
  })).sort((a, b) => b.nilai - a.nilai);

  /* ---------- Chat: data ---------- */
  const CHAT_KEY = 'balap_chat';
  const chatLoad = () => store(CHAT_KEY) || [];
  const chatSave = m => store(CHAT_KEY, m);
  const unread = r => chatLoad().filter(m => !m.dibaca && (r === 'panitia' ? m.dari === 'pengunjung' : m.dari === 'panitia')).length;
  function chatRead(r) {
    const msgs = chatLoad();
    let changed = false;
    msgs.forEach(m => {
      if (!m.dibaca && (r === 'panitia' ? m.dari === 'pengunjung' : m.dari === 'panitia')) { m.dibaca = true; changed = true; }
    });
    if (changed) chatSave(msgs);
  }
  function chatAdd(dari, teks) {
    const msgs = chatLoad();
    msgs.push({ dari: dari, teks: teks, waktu: jam(), dibaca: false });
    if (dari === 'pengunjung' && msgs.filter(m => m.dari === 'pengunjung').length === 1) {
      msgs.push({ dari: 'sistem', teks: 'Pertanyaanmu sudah diterima. Panitia akan membalas di sini.', waktu: jam(), dibaca: true });
    }
    chatSave(msgs);
  }

  /* ---------- Penyimpanan fitur internal ---------- */
  const STOCK_HISTORY_KEY = 'balap_stok_history';
  const DONATION_KEY = 'balap_donasi_barang';
  const ACTIVITY_KEY = 'balap_kegiatan';
  const SETTINGS_KEY = 'balap_pengaturan';
  const FINANCE_KEY = 'balap_keuangan';

  const loadList = key => store(key) || [];
  const saveList = (key, list) => store(key, list);
  const stockHistory = () => loadList(STOCK_HISTORY_KEY);
  const barangDonasi = () => loadList(DONATION_KEY);
  const activities = () => loadList(ACTIVITY_KEY);
  const authLoad = () => null;
  const settingsLoad = () => {
    const local = store(SETTINGS_KEY) || {};
    return Object.assign({ logo: local.logo, banner: local.banner, qris: local.qris }, serverSiteSettings || {});
  };
  const financeLoad = () => ({ masuk: [], keluar: [], penyaluran: [] });
  async function saveSiteSettings(patch) {
    if (sessionRole !== 'admin' || localPreview) throw new Error('Hanya admin yang dapat mengubah pengaturan website.');
    if (typeof BALAPApi.saveSiteSettings !== 'function') throw new Error('Penyimpanan pengaturan membutuhkan koneksi Supabase.');
    const updated = Object.assign({}, serverSiteSettings || {}, patch);
    const result = await BALAPApi.saveSiteSettings(updated);
    serverSiteSettings = result.settings || updated;
    return serverSiteSettings;
  }
  const imageFileToDataUrl = file => new Promise((resolve, reject) => {
    if (!file) { resolve(null); return; }
    if (!file.type.startsWith('image/')) { reject(new Error('File harus berupa gambar')); return; }
    if (file.size > 1024 * 1024) { reject(new Error('Ukuran gambar maksimal 1 MB')); return; }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Gambar gagal dibaca'));
    reader.readAsDataURL(file);
  });
  function applySiteImages() {
    const s = settingsLoad();
    const logo = s.logo || 'assets/images/logo.jpg';
    document.querySelectorAll('.brand-logo, .welcome-logo, .rpt-logo').forEach(img => { img.src = logo; });
    const favicon = document.querySelector('link[rel="icon"]');
    if (favicon) favicon.href = logo;
  }
  const msgHtml = (m, sebagai) => {
    if (m.dari === 'sistem') return '<div class="msg sys">' + esc(m.teks) + '</div>';
    const me = m.dari === sebagai;
    return '<div class="msg ' + (me ? 'me' : 'them') + '">' + esc(m.teks) + '<small>' + (me ? 'Kamu' : (m.dari === 'panitia' ? 'Panitia' : 'Pengunjung')) + ' - ' + esc(m.waktu) + '</small></div>';
  };

  /* ---------- Halaman modular ---------- */
  const PAGES = window.BALAPPages || {};
  let kasFilter = 'Semua';
  let lapPilih = 'kas';

  const LAP = [
    ['kas', 'Laporan Kas'],
    ['pendapatan', 'Laporan Pendapatan'],
    ['stok', 'Laporan Stok Karung'],
    ['penyaluran', 'Laporan Penyaluran Dana'],
    ['lengkap', 'Laporan Lengkap']
  ];

  function rtable(heads, rows, rightFrom) {
    const cell = (i, extra) => 'border:1px solid #000;padding:6px 8px;text-align:' + (i >= rightFrom ? 'right;white-space:nowrap' : 'left') + (extra || '');
    const th = heads.map((h, i) => '<th style="' + cell(i, ';background:#EDEDED') + '">' + esc(h) + '</th>').join('');
    const tr = rows.map(r => '<tr>' + r.map((c, i) => '<td style="' + cell(i, r.bold ? ';font-weight:bold' : '') + '">' + esc(c) + '</td>').join('') + '</tr>').join('');
    return '<table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;width:100%;font-size:11pt"><thead><tr>' + th + '</tr></thead><tbody>' + tr + '</tbody></table>';
  }
  const bold = a => { a.bold = true; return a; };
  const secKas = () => {
    const k = buildKas();
    return '<h3>Laporan Kas</h3><p>Total kas masuk: <b>' + rp(sum(k.map(r => r.masuk))) + '</b>. Total kas keluar: <b>' + rp(sum(k.map(r => r.keluar))) + '</b>. Saldo kas: <b>' + rp(saldoKas()) + '</b>.</p>' +
      rtable(['Waktu', 'Keterangan', 'Kategori', 'Masuk', 'Keluar', 'Saldo'], k.map(r => [r.tgl, r.ket, r.kat, r.masuk ? rp(r.masuk) : '', r.keluar ? rp(r.keluar) : '', rp(r.saldo)]), 3);
  };
  const secPendapatan = () => {
    const tahun = serverAnnualIncome
      ? serverAnnualIncome.map(item => ({ tahun: item.year, total: item.amount }))
      : [];
    const per = psKode.map(k => [k + (psMap[k].isi ? ' (' + psMap[k].isi + ')' : ''), rp(penjualanPS(k))]);
    const donationIncome = serverFinance
      ? sum(serverFinance.filter(row => row.category === 'donasi').map(row => Number(row.income) || 0))
      : 0;
    return '<h3>Laporan Pendapatan</h3><h4>Pendapatan tahunan</h4>' +
      (tahun.length ? rtable(['Tahun', 'Pendapatan'], tahun.map(t => [String(t.tahun), rp(t.total)]), 1) : '<p>Belum ada data pendapatan tahunan.</p>') +
      '<h4>Pendapatan per Pit Stop</h4>' +
      (totalPenjualan() ? rtable(['Pit Stop', 'Total penjualan'], per, 1) : '<p>Belum ada data penjualan.</p>') +
      '<p>Donasi tercatat: <b>' + rp(donationIncome) + '</b>. Total pendapatan: <b>' + rp(totalPendapatan()) + '</b>.</p>';
  };
  const secStok = () => {
    const rows = (serverStock || []).filter(item => item.incoming > 0)
      .map(item => [item.code, String(item.incoming)]);
    if (!serverStock) {
      psKode.forEach(k => {
        const amount = Number(D.karung[k] && D.karung[k].masuk) || 0;
        if (amount > 0) rows.push([k, String(amount)]);
      });
    }
    return '<h3>Laporan Stok Karung</h3><p>Jumlah yang dicatat adalah karung Pit Stop yang sudah terisi dan dihitung.</p>' +
      (rows.length ? rtable(['Pit Stop', 'Karung terisi'], rows, 1) : '<p>Belum ada data stok karung.</p>');
  };
  const secPenyaluran = () => {
    const pend = totalPendapatan(), ops = totalOperasional(), sal = totalPenyaluran(), sisa = pend - ops - sal;
    const distributions = serverDistributions || [];
    const expenses = serverFinance
      ? serverFinance.filter(row => row.category === 'operasional' && row.expense > 0)
      : [];
    return '<h3>Laporan Penyaluran Dana</h3>' +
      rtable(['Pembagian dana', 'Jumlah', 'Persen'], [['Disalurkan', rp(sal), pct(sal, pend) + '%'], ['Biaya kegiatan', rp(ops), pct(ops, pend) + '%'], ['Sisa ke kas', rp(sisa), (100 - pct(sal, pend) - pct(ops, pend)) + '%'], bold(['Total pendapatan', rp(pend), '100%'])], 1) +
      '<h4>Penerima dana</h4>' + (distributions.length
        ? rtable(['Penerima', 'Keterangan', 'Jumlah'], distributions.map(p => [p.recipient, p.description, rp(p.amount)]), 2)
        : '<p>Belum ada data penyaluran.</p>') +
      '<h4>Biaya kegiatan</h4>' + (expenses.length
        ? rtable(['Waktu', 'Keterangan', 'Jumlah'], expenses.map(row => [row.date, row.description, rp(row.expense)]), 2)
        : '<p>Belum ada data biaya kegiatan.</p>');
  };
  function laporanHtml(r, logo) {
    const judul = LAP.filter(l => l[0] === r)[0][1];
    const parts = r === 'lengkap' ? [secKas, secPendapatan, secStok, secPenyaluran] : [{ kas: secKas, pendapatan: secPendapatan, stok: secStok, penyaluran: secPenyaluran }[r]];
    const tgl = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    const reportSettings = settingsLoad();
    const reportLogo = reportSettings.logo || 'assets/images/logo.jpg';
    const organization = reportSettings.organisasi || D.organisasi || 'BALAP';
    const slogan = reportSettings.slogan || D.slogan;
    return '<div class="rpt"><div class="rpt-kop">' + (logo ? '<img class="rpt-logo" src="' + esc(reportLogo) + '" alt="" onerror="this.remove()">' : '') +
      '<div><h1>' + esc(organization) + '</h1><p>Bazar Amal Layak Pakai</p>' + (slogan ? '<p>' + esc(slogan) + '</p>' : '') + '</div></div><hr style="border:0;border-top:2px solid #000">' +
      '<h2>' + esc(judul) + ' ' + D.tahunIni + '</h2><p>Dicetak pada ' + tgl + '</p>' + parts.map(f => f()).join('') +
      '<table style="width:100%;margin-top:32px;border:0"><tr><td style="border:0;text-align:center;width:50%">Bendahara<br><br><br><br>' + esc(reportSettings.bendahara || '') + '</td><td style="border:0;text-align:center;width:50%">Ketua panitia<br><br><br><br>' + esc(reportSettings.ketuaPanitia || '') + '</td></tr></table></div>';
  }
  const lapNama = r => 'Laporan-' + r + '-BALAP-' + D.tahunIni;
  function cetakPDF(r) {
    const area = document.createElement('div');
    area.id = 'printArea';
    area.innerHTML = laporanHtml(r, true);
    document.body.appendChild(area);
    const judulLama = document.title;
    document.title = lapNama(r);
    const bersih = () => { area.remove(); document.title = judulLama; window.removeEventListener('afterprint', bersih); };
    window.addEventListener('afterprint', bersih);
    setTimeout(() => window.print(), 100);
  }
  function unduhWord(r) {
    const head = '<html><head><meta charset="utf-8"><title>' + esc(lapNama(r)) + '</title><style>@page{size:21cm 29.7cm;margin:2cm}body{font-family:Arial,sans-serif;font-size:11pt}table{border-collapse:collapse}</style></head><body>';
    const blob = new Blob(['﻿', head + laporanHtml(r, false) + '</body></html>'], { type: 'application/msword' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = lapNama(r) + '.doc';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  /* ---------- Menu ---------- */
  const MENU = {
    panitia: [
      { g: 'Menu utama', items: [['dashboard', 'Dashboard', 'dashboard'], ['berita', 'Berita', 'news']] },
      { g: 'Manajemen', items: [['stok', 'Stok Karung', 'box'], ['donatur', 'Donasi Barang', 'heart'], ['pertanyaan', 'Pertanyaan', 'chat']] },
      { g: 'Keuangan', items: [['pendapatan', 'Pendapatan', 'chart'], ['data-bazar', 'Rekap BALAP 15', 'file'], ['kas', 'Laporan Kas', 'wallet'], ['penyaluran', 'Penyaluran Dana', 'heart'], ['laporan', 'Unduh Laporan', 'file']] },
      { g: 'Informasi', items: [['pitstop', 'Pit Stop', 'flag'], ['logistik', 'Donatur Logistik', 'box'], ['posko', 'Posko Barang', 'pin'], ['kontak', 'Kontak Person', 'phone'], ['donasi', 'Donasi QRIS', 'qr']] },
      { g: 'Sistem', items: [['kegiatan', 'Riwayat Kegiatan', 'trophy'], ['pengaturan', 'Pengaturan', 'user']] }
    ],
    pengunjung: [
      { g: 'Menu utama', items: [['beranda', 'Beranda', 'home']] },
      { g: 'Informasi', items: [['pitstop', 'Pit Stop', 'flag'], ['logistik', 'Donatur Logistik', 'box'], ['posko', 'Kirim Barang', 'pin'], ['donasi', 'Donasi QRIS', 'qr'], ['kontak', 'Kontak Person', 'phone']] },
      { g: 'Transparansi', items: [['penyaluran', 'Penyaluran Dana', 'heart']] }
    ]
  };
  const TITLES = {
    dashboard: ['Dashboard', 'Ringkasan bazar BALAP'],
    beranda: ['Beranda', 'Bazar Amal Layak Pakai'],
    berita: ['Berita', 'Kabar untuk panitia dan pengunjung'],
    stok: ['Stok Karung', 'Jumlah karung di setiap Pit Stop'],
    pertanyaan: ['Pertanyaan', 'Chat dari pengunjung'],
    pendapatan: ['Pendapatan', 'Tahunan dan per Pit Stop'],
    'data-bazar': ['Rekap BALAP 15', 'Penjualan, garap karung, dan pertanggungjawaban'],
    kas: ['Laporan Kas', 'Uang masuk dan keluar BALAP'],
    penyaluran: ['Penyaluran Dana', 'Hasil bazar disalurkan ke mana'],
    laporan: ['Unduh Laporan', 'Simpan laporan sebagai PDF atau Word'],
    pitstop: ['Pit Stop', 'Lima tenda BALAP'],
    logistik: ['Donatur Logistik', 'Daftar donasi logistik BALAP'],
    posko: ['Posko dan Kirim Barang', 'Barang dikirim ke mana dan hubungi siapa'],
    kontak: ['Kontak Person', 'Hubungi panitia'],
    donasi: ['Donasi QRIS', 'Bantu BALAP lewat donasi'],
    login: ['Login', 'Masuk ke dashboard internal'],
    donatur: ['Donasi Barang', 'Pendaftaran dan pengelolaan donatur'],
    pengaturan: ['Pengaturan', 'Informasi website dan akun panitia'],
    kegiatan: ['Riwayat Kegiatan', 'Data per tahun dan periode']
  };

  /* ---------- State dan router ---------- */
  let role = 'pengunjung';
  let sessionRole = null;
  let localPreview = false;
  const canDeleteRecord = createdBy => !localPreview && (
    sessionRole === 'admin' ||
    (sessionRole === 'panitia' && Boolean(sessionUserId) && createdBy === sessionUserId)
  );
  let chatOpen = false;
  const canUseLocalPreview = () => location.protocol === 'file:' ||
    (['http:', 'https:'].indexOf(location.protocol) >= 0 &&
      ['localhost', '127.0.0.1', '::1', '[::1]'].indexOf(location.hostname) >= 0);
  const home = () => (role === 'panitia' ? 'dashboard' : 'beranda');
  const allowed = () => MENU[role].reduce((a, g) => a.concat(g.items.map(i => i[0])), []).concat(role === 'pengunjung' ? ['login'] : []);
  const staffRoutes = MENU.panitia.reduce((a, g) => a.concat(g.items.map(i => i[0])), []);
  const route = () => {
    const r = (location.hash || '').replace(/^#\/?/, '');
    if (allowed().indexOf(r) >= 0) return r;
    return role === 'pengunjung' && staffRoutes.indexOf(r) >= 0 ? 'login' : home();
  };

  async function loadRouteData(currentRoute) {
    if (localPreview) return;
    if (['dashboard', 'beranda', 'pitstop', 'logistik', 'posko', 'kontak', 'donasi', 'laporan', 'pengaturan'].indexOf(currentRoute) >= 0 &&
        typeof BALAPApi.siteSettings === 'function') {
      const settings = await BALAPApi.siteSettings();
      serverSiteSettings = settings.settings || {};
    }
    if (currentRoute === 'dashboard') {
      const results = await Promise.all([
        BALAPApi.news(), BALAPApi.stock(), BALAPApi.sales(),
        BALAPApi.finance(), BALAPApi.distributions()
      ]);
      serverNews = results[0].items.map(item => ({
        id: item.id,
        label: item.label || 'Info',
        judul: item.judul,
        isi: item.isi,
        tanggal: item.tanggal ? new Date(String(item.tanggal).replace(' ', 'T')).toLocaleDateString('id-ID') : ''
      }));
      serverStock = results[1].items.map(item => ({
        id: item.id, code: item.kode, name: item.nama, category: item.isi || '',
        color: item.warna || '#8E2836', incoming: Number(item.jumlah_masuk)
      }));
      serverSales = results[2].items;
      serverFinance = results[3].items;
      serverDistributions = results[4].items.map(item => ({
        id: item.id, recipient: item.penerima, amount: Number(item.jumlah),
        description: item.keterangan || '', color: item.warna || '#8E2836',
        date: item.tanggal || ''
      }));
    } else if (currentRoute === 'berita' || currentRoute === 'beranda') {
      const result = await BALAPApi.news();
      serverNews = result.items.map(item => ({
        id: item.id,
        label: item.label || 'Info',
        judul: item.judul,
        isi: item.isi,
        tanggal: item.tanggal ? new Date(String(item.tanggal).replace(' ', 'T')).toLocaleDateString('id-ID') : ''
      }));
    } else if (currentRoute === 'stok') {
      serverStockLoadState = 'loading';
      let result;
      try {
        result = await BALAPApi.stock();
      } catch (error) {
        serverStockLoadState = 'error';
        throw error;
      }
      serverStock = result.items.map(item => ({
        id: item.id,
        code: item.kode,
        name: item.nama,
        category: item.isi || '',
        color: item.warna || '#8E2836',
        incoming: Number(item.jumlah_masuk),
      }));
      serverStockLoadState = 'loaded';
      serverStockHistory = null;
      if (typeof BALAPApi.stockHistory === 'function') {
        try {
          const history = await BALAPApi.stockHistory();
          serverStockHistory = history.items;
        } catch (error) {
          serverStockHistory = [];
          throw error;
        }
      }
      const garap = await BALAPApi.garap();
      serverGarap = garap.items;
    } else if (currentRoute === 'kas') {
      const result = await BALAPApi.finance();
      serverFinance = result.items;
    } else if (currentRoute === 'data-bazar') {
      const results = await Promise.all([
        BALAPApi.sales(),
        BALAPApi.garap(),
        BALAPApi.finance()
      ]);
      serverSales = results[0].items;
      serverGarap = results[1].items;
      serverFinance = results[2].items;
    } else if (currentRoute === 'penyaluran') {
      const results = await Promise.all([BALAPApi.distributions(), BALAPApi.finance()]);
      serverDistributions = results[0].items.map(item => ({
        id: item.id,
        recipient: item.penerima,
        amount: Number(item.jumlah),
        description: item.keterangan || '',
        color: item.warna || '#8E2836',
        date: item.tanggal || ''
      }));
      serverFinance = results[1].items;
    } else if (currentRoute === 'pendapatan' || currentRoute === 'laporan') {
      const results = await Promise.all([
        BALAPApi.annualIncome(), BALAPApi.sales(),
        BALAPApi.finance(), BALAPApi.stock(), BALAPApi.distributions()
      ]);
      serverAnnualIncome = results[0].items;
      serverSales = results[1].items;
      serverFinance = results[2].items;
      serverStock = results[3].items.map(item => ({
        id: item.id, code: item.kode, name: item.nama, category: item.isi || '',
        color: item.warna || '#8E2836', incoming: Number(item.jumlah_masuk)
      }));
      serverDistributions = results[4].items.map(item => ({
        id: item.id, recipient: item.penerima, amount: Number(item.jumlah),
        description: item.keterangan || '', color: item.warna || '#8E2836',
        date: item.tanggal || ''
      }));
    } else if ((currentRoute === 'donatur' || currentRoute === 'donasi') && sessionRole) {
      const result = await BALAPApi.donations();
      serverDonations = result.items;
    } else if (currentRoute === 'pengaturan' && sessionRole === 'admin') {
      const result = await BALAPApi.users();
      serverUsers = result.items;
    }
  }

  let routeRenderGeneration = 0;
  async function renderRoute(scroll) {
    const generation = ++routeRenderGeneration;
    const currentRoute = route();
    if (currentRoute === 'stok' && !localPreview) serverStockLoadState = 'loading';
    renderChrome();
    renderView(scroll, currentRoute);
    renderChat();
    try {
      await loadRouteData(currentRoute);
    } catch (error) {
      if (generation !== routeRenderGeneration || route() !== currentRoute) return;
      toast(error.message);
    }
    if (generation !== routeRenderGeneration || route() !== currentRoute) return;
    renderView(false, currentRoute);
    renderChat();
  }

  window.BALAPApp = {
    D, $, esc, rp, sum, pct, ic, psKode, psMap,
    penjualanPS, totalPenjualan, totalPendapatan, totalOperasional,
    totalPenyaluran, totalKarung, saldoKas, buildKas,
    stat, statV, bannerHtml, beritaList, rankRows, psRows, barChart, legend,
    chatLoad, chatSave, unread, chatRead, chatAdd, msgHtml,
    loadList, saveList, stockHistory, barangDonasi, activities, authLoad,
    settingsLoad, saveSiteSettings, financeLoad, semuaBerita,
    store, toast, imageFileToDataUrl, applySiteImages,
    getRole: () => role,
    getSessionRole: () => sessionRole,
    getSessionUserId: () => sessionUserId,
    canDeleteRecord,
    isSetupRequired: () => setupRequired,
    isInvitePending: () => invitePending,
    getPendingInviteUsername: () => pendingInviteUsername,
    canUseLocalPreview,
    isLocalPreview: () => localPreview,
    isFilePreview: () => location.protocol === 'file:',
    getServerStock: () => serverStock,
    getServerStockLoadState: () => serverStockLoadState,
    getServerStockHistory: () => serverStockHistory,
    getServerFinance: () => serverFinance,
    getServerDistributions: () => serverDistributions,
    getServerDonations: () => serverDonations,
    getServerAnnualIncome: () => serverAnnualIncome,
    getServerUsers: () => serverUsers,
    getServerSales: () => serverSales,
    getServerGarap: () => serverGarap,
    getKasFilter: () => kasFilter,
    setKasFilter: value => { kasFilter = value; },
    getLapPilih: () => lapPilih,
    setLapPilih: value => { lapPilih = value; },
    LAP, laporanHtml, cetakPDF, unduhWord
  };

  function renderChrome() {
    const r = route();
    const n = unread(role);
    const menu = MENU[role].map(g => {
      if (sessionRole !== 'admin') g = { g: g.g, items: g.items.filter(i => i[0] !== 'pengaturan') };
      return g;
    }).filter(g => g.items.length);
    $('#nav').innerHTML = menu.map(g =>
      '<p class="nav-group">' + g.g + '</p>' + g.items.map(i =>
        '<a class="nav-item' + (i[0] === r ? ' active' : '') + '" href="#/' + i[0] + '"' + (i[0] === r ? ' aria-current="page"' : '') + '>' + ic(i[2]) + '<span>' + i[1] + '</span>' + (i[0] === 'pertanyaan' && n ? '<span class="badge">' + n + '</span>' : '') + '</a>').join('')).join('');
    $('#pageTitle').textContent = TITLES[r][0];
    $('#pageSub').textContent = TITLES[r][1];
    $('#rolePill').textContent = role === 'panitia'
      ? (localPreview ? 'Pratinjau Panitia (lokal)' : (sessionRole === 'admin' ? 'Admin (akses penuh)' : 'Panitia'))
      : 'Pengunjung';
    if ($('#authButton')) $('#authButton').textContent = role === 'panitia' ? 'Keluar' : 'Masuk panitia';
    $('#menuBtn').innerHTML = ic('menu');
    $('#bell').innerHTML = ic('bell') + (n ? '<span class="badge">' + n + '</span>' : '');
    $('#bell').setAttribute('aria-label', n ? n + ' pesan baru' : 'Tidak ada pesan baru');
    applySiteImages();
    const du = $('#dashUnread');
    if (du) du.textContent = unread('panitia');
  }

  function renderView(scroll, pageRoute) {
    const r = pageRoute || route();
    $('#view').innerHTML = PAGES[r]();
    if (r === 'pertanyaan') { chatRead('panitia'); renderChrome(); const t = $('#thread'); if (t) t.scrollTop = t.scrollHeight; }
    if (scroll) window.scrollTo(0, 0);
  }

  function renderChat() {
    const box = $('#chat');
    if (role !== 'pengunjung') { box.innerHTML = ''; return; }
    const draft = $('#cText') ? $('#cText').value : '';
    const n = unread('pengunjung');
    let html = '<button class="fab" data-action="chat-toggle" aria-expanded="' + chatOpen + '">' + ic('chat', 22) + '<span>Tanya panitia</span>' + (n && !chatOpen ? '<span class="badge">' + n + '</span>' : '') + '</button>';
    if (chatOpen) {
      const msgs = chatLoad();
      html += '<div class="chat-panel" role="dialog" aria-label="Chat dengan panitia"><div class="chat-head"><div><strong>Tanya Panitia</strong><small>Pertanyaanmu dibaca panitia BALAP</small></div><button class="icon-btn" data-action="chat-toggle" aria-label="Tutup chat">' + ic('x', 18) + '</button></div>' +
        '<div class="msgs" id="msgs"><div class="msg them">Halo! Ada yang mau ditanyakan soal BALAP?<small>Panitia</small></div>' + msgs.map(m => msgHtml(m, 'pengunjung')).join('') + '</div>' +
        (msgs.length ? '' : '<div class="quick">' + ['Kapan bazar dibuka?', 'Di mana lokasinya?', 'Mau kirim barang ke mana?'].map(q => '<button data-action="chat-chip" data-q="' + q + '">' + q + '</button>').join('') + '</div>') +
        '<form class="chat-form" id="chatForm"><input id="cText" placeholder="Tulis pertanyaan" maxlength="300" autocomplete="off" aria-label="Pertanyaan"><button class="btn" type="submit" aria-label="Kirim">' + ic('send', 18) + '</button></form></div>';
    }
    box.innerHTML = html;
    if (chatOpen) {
      const m = $('#msgs'); if (m) m.scrollTop = m.scrollHeight;
      if (draft) $('#cText').value = draft;
    }
  }

  function render(scroll) {
    renderChrome();
    renderView(scroll);
    renderChat();
  }

  function toast(text) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = text;
    $('#toasts').appendChild(el);
    setTimeout(() => el.remove(), 5000);
  }

  async function deleteRecord(kind, id) {
    if (!sessionRole || localPreview || (kind === 'annual-income' && sessionRole !== 'admin')) {
      toast(kind === 'annual-income' ? 'Hanya admin yang dapat menghapus pendapatan tahunan.' : 'Akun ini tidak dapat menghapus data tersebut.');
      return;
    }
    const records = {
      news: { label: 'berita', refresh: 'berita', remove: BALAPApi.deleteNews },
      stock: { label: 'catatan penambahan stok dan jumlah karungnya', refresh: 'stok', remove: BALAPApi.deleteStockEntry },
      distribution: { label: 'penyaluran dana', refresh: 'penyaluran', remove: BALAPApi.deleteDistribution },
      sale: { label: 'rekap penjualan', refresh: 'data-bazar', remove: BALAPApi.deleteSale },
      garap: { label: 'rekap garap', refresh: 'data-bazar', remove: BALAPApi.deleteGarap },
      finance: { label: 'transaksi keuangan', refresh: 'data-bazar', remove: BALAPApi.deleteFinance },
      donation: { label: 'pendaftaran donasi barang', refresh: 'current', remove: BALAPApi.deleteDonation },
      'annual-income': { label: 'pendapatan tahunan', refresh: 'pendapatan', remove: BALAPApi.deleteAnnualIncome }
    };
    const record = records[kind];
    if (!record || !id) {
      toast('Data yang akan dihapus tidak valid.');
      return;
    }
    if (!window.confirm('Hapus ' + record.label + '? Tindakan ini tidak dapat dibatalkan.')) return;
    try {
      await record.remove(kind === 'annual-income' ? Number(id) : id);
    } catch (error) {
      toast(error.message);
      return;
    }
    try {
      await loadRouteData(record.refresh === 'current' ? route() : record.refresh);
      renderView(false);
      renderChrome();
      toast('Data berhasil dihapus.');
    } catch (error) {
      renderView(false);
      renderChrome();
      toast('Data sudah terhapus, tetapi daftar gagal diperbarui: ' + error.message);
    }
  }

  function setRole(r) {
    role = r;
    chatOpen = false;
    const target = '#/' + home();
    if (location.hash !== target) location.hash = target; else renderRoute(true);
    if (r === 'panitia' && unread('panitia')) toast(unread('panitia') + ' pertanyaan baru dari pengunjung');
  }

  function enterLocalPreview() {
    if (!canUseLocalPreview()) {
      toast('Mode pratinjau hanya tersedia di file lokal atau localhost.');
      return;
    }
    localPreview = true;
    sessionRole = 'panitia';
    sessionUserId = null;
    serverStock = null;
    serverStockHistory = null;
    serverStockLoadState = 'idle';
    setupRequired = false;
    setRole('panitia');
    toast('Pratinjau lokal aktif. Perubahan yang memerlukan server tidak akan disimpan.');
  }

  /* ---------- Event ---------- */
  document.addEventListener('click', e => {
    const roleBtn = e.target.closest('[data-role]');
    if (roleBtn) { setRole(roleBtn.getAttribute('data-role')); return; }
    const a = e.target.closest('[data-action]');
    if (!a) { if (e.target.closest('.nav-item')) $('.app').classList.remove('nav-open'); return; }
    const act = a.getAttribute('data-action');
    if (act === 'delete-record') {
      deleteRecord(a.getAttribute('data-kind'), a.getAttribute('data-id'));
    } else if (act === 'clear-site-image') {
      if (sessionRole !== 'admin' || localPreview) { toast('Hanya admin yang dapat mengubah gambar website.'); return; }
      const key = a.getAttribute('data-image');
      const ids = { Logo: 'logo', Banner: 'banner', Qris: 'qris' };
      if (!ids[key]) { toast('Gambar tidak dikenal.'); return; }
      const field = document.getElementById('s' + key);
      const file = document.getElementById('s' + key + 'File');
      const preview = document.getElementById(ids[key] + 'Preview');
      if (field) field.value = '';
      if (file) file.value = '';
      if (preview) { preview.removeAttribute('src'); preview.hidden = true; }
    } else if (act === 'logistik-add-row') {
      if (sessionRole !== 'admin' || localPreview) { toast('Hanya admin yang dapat mengubah donatur logistik.'); return; }
      const body = document.getElementById('logistikRows');
      if (!body) { toast('Tabel donatur logistik tidak ditemukan.'); return; }
      const row = document.createElement('tr');
      row.setAttribute('data-logistics-row', '');
      row.innerHTML = '<td><input aria-label="Hari" data-field="hari" maxlength="100"></td>' +
        '<td><input aria-label="Tanggal" data-field="tanggal" maxlength="150"></td>' +
        '<td><input aria-label="Kategori" data-field="kategori" maxlength="100"></td>' +
        '<td><input aria-label="Logistik" data-field="barang" maxlength="300"></td>' +
        '<td><input aria-label="Donatur" data-field="donatur" maxlength="200"></td>' +
        '<td><button class="btn ghost sm danger" type="button" data-action="logistik-remove-row">Hapus</button></td>';
      body.appendChild(row);
      row.querySelector('input').focus();
    } else if (act === 'logistik-remove-row') {
      if (sessionRole !== 'admin' || localPreview) { toast('Hanya admin yang dapat mengubah donatur logistik.'); return; }
      const row = a.closest('[data-logistics-row]');
      if (row) row.remove();
    } else if (act === 'delete-contact') {
      if (sessionRole !== 'admin' || localPreview) { toast('Hanya admin yang dapat mengubah kontak person.'); return; }
      if (!window.confirm('Hapus kontak person ini?')) return;
      const contactId = a.getAttribute('data-id');
      const contacts = (settingsLoad().contacts || D.kontak).map((item, index) =>
        Object.assign({ id: 'contact-' + index }, item));
      saveSiteSettings({ contacts: contacts.filter(item => item.id !== contactId) }).then(() => {
        renderView(false);
        toast('Kontak person berhasil dihapus.');
      }).catch(error => toast(error.message));
    } else if (act === 'edit-garap') {
      if (sessionRole !== 'admin' || localPreview) { toast('Hanya admin yang dapat mengubah rekap stok.'); return; }
      const selected = (serverGarap || []).find(item => item.id === a.getAttribute('data-id'));
      if (!selected) { toast('Rekap garap tidak ditemukan.'); return; }
      const values = {
        date: selected.date, ps1: selected.ps1, ps2: selected.ps2,
        ps3Anak: selected.ps3Anak, ps3Seragam: selected.ps3Seragam,
        ps3Cowok: selected.ps3Cowok, ps3Religi: selected.ps3Religi,
        ps3Lainnya: selected.ps3Lainnya, ps4: selected.ps4, ps5: selected.ps5,
        boxPs4: selected.boxPs4
      };
      Object.keys(values).forEach(key => {
        const input = document.querySelector('#stockGarapForm [name="' + key + '"]');
        if (input) input.value = values[key];
      });
      $('#stockGarapForm').scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else if (act === 'user-role-save') {
      if (sessionRole !== 'admin' || localPreview) { toast('Hanya admin yang dapat mengubah peran.'); return; }
      const row = a.closest('tr');
      const select = row && row.querySelector('select[data-user-role]');
      const userId = a.getAttribute('data-id');
      if (!userId || !select) { toast('Data pengguna tidak valid.'); return; }
      if (!window.confirm('Simpan perubahan peran pengguna ini?')) return;
      BALAPApi.updateUserRole({ userId: userId, role: select.value }).then(async () => {
        await loadRouteData('pengaturan');
        renderView(false);
        toast('Peran pengguna berhasil diperbarui.');
      }).catch(error => toast(error.message));
    } else if (act === 'user-username-save') {
      if (sessionRole !== 'admin' || localPreview) { toast('Hanya admin yang dapat mengubah username.'); return; }
      const row = a.closest('tr');
      const input = row && row.querySelector('input[data-user-username]');
      const userId = a.getAttribute('data-id');
      if (!userId || !input || !input.value.trim()) { toast('Username wajib diisi.'); return; }
      BALAPApi.updateUserUsername({ userId: userId, username: input.value.trim() }).then(async () => {
        await loadRouteData('pengaturan');
        renderView(false);
        toast('Username pengguna berhasil diperbarui.');
      }).catch(error => toast(error.message));
    } else if (act === 'local-preview') {
      enterLocalPreview();
    } else if (act === 'auth-toggle') {
      if (role === 'panitia') {
        if (localPreview) {
          localPreview = false;
          sessionRole = null;
          sessionUserId = null;
          setRole('pengunjung');
        } else {
          BALAPApi.logout().then(() => {
            sessionRole = null;
            sessionUserId = null;
            setRole('pengunjung');
          }).catch(error => toast(error.message));
        }
      } else {
        location.hash = '#/login';
        if (route() === 'login') render(true);
      }
    } else if (act === 'nav-open') $('.app').classList.add('nav-open');
    else if (act === 'nav-close') $('.app').classList.remove('nav-open');
    else if (act === 'bell') {
      if (role === 'panitia') location.hash = '#/pertanyaan'; else { chatOpen = true; chatRead('pengunjung'); renderChrome(); renderChat(); }
    } else if (act === 'chat-toggle') {
      chatOpen = !chatOpen;
      if (chatOpen) chatRead('pengunjung');
      renderChrome(); renderChat();
    } else if (act === 'chat-chip') {
      chatAdd('pengunjung', a.getAttribute('data-q'));
      renderChat();
    } else if (act === 'lap-pilih') { lapPilih = a.getAttribute('data-r'); renderView(false); }
    else if (act === 'lap-pdf') { cetakPDF(lapPilih); }
    else if (act === 'lap-doc') { unduhWord(lapPilih); }
    else if (act === 'kas-filter') { kasFilter = a.getAttribute('data-f'); renderView(false); }
    else if (act === 'backup-data') {
      const backup = { version: 1, exportedAt: new Date().toISOString(), pitstops: D.pitstops, karung: D.karung, stockHistory: serverStockHistory || stockHistory(), donations: barangDonasi(), activities: activities(), finance: financeLoad(), settings: settingsLoad(), chat: chatLoad() };
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url; link.download = 'backup-BALAP-' + D.tahunIni + '.json';
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast('Cadangan data berhasil dibuat');
    } else if (act === 'print-backup-guide') {
      window.alert('Untuk sinkronisasi lintas perangkat: gunakan Firebase atau Supabase. Pasang kredensial proyek pada file konfigurasi, aktifkan login dan database, lalu ganti penyimpanan localStorage pada fitur ini.');
    }
  });

  document.addEventListener('change', e => {
    const input = e.target;
    const types = { sLogoFile: ['logoPreview', 'sLogo'], sBannerFile: ['bannerPreview', 'sBanner'], sQrisFile: ['qrisPreview', 'sQris'] };
    if (!types[input.id]) return;
    const file = input.files && input.files[0];
    if (!file) return;
    imageFileToDataUrl(file).then(dataUrl => {
      const preview = document.getElementById(types[input.id][0]);
      preview.src = dataUrl;
      preview.hidden = false;
      document.getElementById(types[input.id][1]).value = dataUrl;
    }).catch(err => {
      input.value = '';
      toast(err.message);
    });
  });

  document.addEventListener('submit', async e => {
    const f = e.target;
    e.preventDefault();
    if (localPreview && ['loginForm', 'invitePasswordForm', 'beritaForm', 'karungForm', 'financeForm', 'distributionForm', 'settingsForm', 'userForm', 'saleForm', 'garapForm', 'stockGarapForm', 'donasiBarangForm', 'annualIncomeForm', 'activityExpenseForm', 'poskoForm', 'contactAddForm', 'contactEditForm', 'reportSignatoriesForm', 'logistikForm'].indexOf(f.id) >= 0) {
      toast('Mode pratinjau: perubahan ini tidak disimpan karena backend belum tersedia.');
      return;
    }
    if (f.id === 'loginForm') {
      try {
        if (setupRequired) {
          await BALAPApi.setup({
            email: $('#loginEmail').value.trim(),
            username: $('#loginUsername').value.trim(),
            setupSecret: $('#loginSetupSecret').value
          });
          setupRequired = false;
          renderView(false);
          toast('Undangan admin terkirim. Buka email untuk mengaktifkan akun.');
          return;
        }
        const result = await BALAPApi.login({
          email: $('#loginEmail').value.trim(),
          password: $('#loginPass').value
        });
        sessionRole = result.user.role;
        sessionUserId = result.user.id;
        invitePending = false;
        pendingInviteUsername = '';
        setRole('panitia');
      } catch (error) {
        toast(error.message);
      }
    } else if (f.id === 'invitePasswordForm') {
      const password = $('#invitePassword').value;
      if (password !== $('#invitePasswordConfirm').value) {
        toast('Konfirmasi kata sandi tidak sama.');
        return;
      }
      try {
        const result = await BALAPApi.completeInvite(password);
        sessionRole = result.user.role;
        sessionUserId = result.user.id;
        invitePending = false;
        pendingInviteUsername = '';
        setRole('panitia');
      } catch (error) {
        toast(error.message);
      }
    } else if (f.id === 'chatForm') {
      const t = $('#cText').value.trim();
      if (!t) return;
      $('#cText').value = '';
      chatAdd('pengunjung', t);
      renderChat();
      const i = $('#cText'); if (i) i.focus();
    } else if (f.id === 'replyForm') {
      const t = $('#rText').value.trim();
      if (!t) return;
      chatAdd('panitia', t);
      renderView(false);
      const i = $('#rText'); if (i) i.focus();
    } else if (f.id === 'beritaForm') {
      try {
        await BALAPApi.addNews({ label: $('#bLabel').value, title: $('#bJudul').value.trim(), content: $('#bIsi').value.trim() });
        await loadRouteData('berita');
        f.reset();
        renderView(false);
        toast('Berita tersimpan ke database');
      } catch (error) {
        toast(error.message);
      }
    } else if (f.id === 'karungForm') {
      const k = $('#kPS').value;
      const n = Math.max(1, Math.min(200, parseInt($('#kJml').value, 10) || 1));
      try {
        await BALAPApi.addStock({ code: k, amount: n });
        await loadRouteData('stok');
        if (!serverStockHistory) {
          const stockItem = serverStock.find(item => item.code === k);
          const h = stockHistory();
          h.push({ ps: k, jumlah: n, setelah: stockItem ? stockItem.incoming : n, waktu: new Date().toLocaleString('id-ID'), petugas: sessionRole || 'panitia' });
          saveList(STOCK_HISTORY_KEY, h);
        }
        f.reset();
        renderView(false);
        renderChrome();
        toast(n + ' karung ditambahkan ke database');
      } catch (error) {
        toast(error.message);
      }
    } else if (f.id === 'donasiBarangForm') {
      try {
        await BALAPApi.addDonation({
          nama: $('#dNama').value.trim(),
          wa: $('#dWa').value.trim(),
          barang: $('#dBarang').value.trim(),
          jumlah: $('#dJumlah').value.trim(),
          alamat: $('#dAlamat').value.trim()
        });
        if (sessionRole) await loadRouteData(route());
        f.reset();
        renderView(false);
        toast('Pendaftaran donasi barang berhasil dikirim.');
      } catch (error) {
        toast(error.message);
      }
    } else if (f.id === 'settingsForm') {
      if (sessionRole !== 'admin') { toast('Hanya admin yang dapat mengubah pengaturan'); return; }
      try {
        const oldSettings = settingsLoad();
        const logo = await imageFileToDataUrl($('#sLogoFile').files[0]) || $('#sLogo').value.trim();
        const banner = await imageFileToDataUrl($('#sBannerFile').files[0]) || $('#sBanner').value.trim();
        const qris = await imageFileToDataUrl($('#sQrisFile').files[0]) || $('#sQris').value.trim();
        const pitstops = D.pitstops.map(p => ({
          kode: p.kode,
          nama: $('#sPitName-' + p.kode).value.trim(),
          isi: $('#sPitCategory-' + p.kode).value.trim(),
          deskripsi: $('#sPitDescription-' + p.kode).value.trim()
        }));
        const siteSettings = {
          organisasi: $('#sOrganisasi').value.trim(),
          slogan: $('#sSlogan').value.trim(),
          tanggalAcara: $('#sTanggalAcara').value.trim(),
          jamAcara: $('#sJamAcara').value.trim(),
          lokasiAcara: $('#sLokasiAcara').value.trim(),
          posko: $('#sPosko').value.trim(),
          alamat: $('#sAlamat').value.trim(),
          jam: $('#sJam').value.trim(),
          cp: $('#sCp').value.trim(),
          wa: $('#sWa').value.trim(),
          donasiInfo: $('#sDonasiInfo').value.trim(),
          namaBank: $('#sBankName').value.trim(),
          nomorRekening: $('#sBankAccount').value.trim(),
          pemilikRekening: $('#sBankHolder').value.trim(),
          pitstops: pitstops,
          kategoriPS4: $('#sKategoriPS4').value.split(/\r?\n/).map(item => item.trim()).filter(Boolean)
        };
        await saveSiteSettings(siteSettings);
        store(SETTINGS_KEY, { ...oldSettings, ...siteSettings, logo, banner, qris });
        applySiteImages();
        renderChrome();
        renderView(false);
      } catch (err) {
        toast(err.message);
        return;
      }
      toast('Pengaturan tersimpan');
    } else if (f.id === 'logistikForm') {
      if (sessionRole !== 'admin' || localPreview) { toast('Hanya admin yang dapat mengubah donatur logistik.'); return; }
      try {
        const entries = Array.from(f.querySelectorAll('[data-logistics-row]')).map(row => {
          const value = field => row.querySelector('[data-field="' + field + '"]').value.trim();
          return {
            hari: value('hari'),
            tanggal: value('tanggal'),
            kategori: value('kategori'),
            barang: value('barang'),
            donatur: value('donatur')
          };
        }).filter(entry => Object.keys(entry).some(key => entry[key]));
        await saveSiteSettings({
          logistik: {
            title: $('#logistikTitle').value.trim(),
            periode: $('#logistikPeriod').value.trim(),
            entries: entries
          }
        });
        renderView(false);
        toast('Informasi donatur logistik berhasil disimpan.');
      } catch (error) {
        toast(error.message);
      }
    } else if (f.id === 'stockGarapForm') {
      try {
        const values = new FormData(f);
        const input = {
          date: values.get('date'),
          ps1: Number(values.get('ps1')), ps2: Number(values.get('ps2')),
          ps3Anak: Number(values.get('ps3Anak')), ps3Seragam: Number(values.get('ps3Seragam')),
          ps3Cowok: Number(values.get('ps3Cowok')), ps3Religi: Number(values.get('ps3Religi')),
          ps3Lainnya: Number(values.get('ps3Lainnya')), ps4: Number(values.get('ps4')),
          ps5: Number(values.get('ps5')), boxPs4: Number(values.get('boxPs4'))
        };
        await BALAPApi.addGarap(input);
        await loadRouteData('stok');
        f.reset();
        renderView(false);
        toast('Rekap karung berhasil disimpan.');
      } catch (error) {
        toast(error.message);
      }
    } else if (f.id === 'annualIncomeForm') {
      try {
        await BALAPApi.saveAnnualIncome({
          year: Number($('#annualIncomeYear').value),
          amount: Number($('#annualIncomeAmount').value)
        });
        await loadRouteData('pendapatan');
        f.reset();
        renderView(false);
        toast('Pendapatan tahunan berhasil disimpan.');
      } catch (error) {
        toast(error.message);
      }
    } else if (f.id === 'activityExpenseForm') {
      try {
        await BALAPApi.addFinance({
          type: 'expense',
          date: $('#activityExpenseDate').value,
          amount: Number($('#activityExpenseAmount').value),
          description: $('#activityExpenseDescription').value.trim()
        });
        await loadRouteData('penyaluran');
        f.reset();
        renderView(false);
        toast('Biaya kegiatan berhasil disimpan.');
      } catch (error) {
        toast(error.message);
      }
    } else if (f.id === 'poskoForm') {
      if (sessionRole !== 'admin') { toast('Hanya admin yang dapat mengubah informasi posko.'); return; }
      try {
        await saveSiteSettings({
          posko: $('#poskoName').value.trim(),
          alamat: $('#poskoAddress').value.trim(),
          jam: $('#poskoHours').value.trim(),
          cp: $('#poskoContact').value.trim(),
          wa: $('#poskoPhone').value.trim()
        });
        renderView(false);
        toast('Informasi posko berhasil disimpan.');
      } catch (error) {
        toast(error.message);
      }
    } else if (f.id === 'contactAddForm' || f.id === 'contactEditForm') {
      if (sessionRole !== 'admin') { toast('Hanya admin yang dapat mengubah kontak person.'); return; }
      try {
        const currentContacts = (settingsLoad().contacts || D.kontak).map((item, index) =>
          Object.assign({ id: 'contact-' + index }, item));
        const contact = {
          id: f.id === 'contactEditForm' ? f.getAttribute('data-contact-id') : 'contact-' + Date.now().toString(36),
          peran: f.querySelector('[name="contactRole"]').value.trim(),
          nama: f.querySelector('[name="contactName"]').value.trim(),
          wa: f.querySelector('[name="contactWa"]').value.trim()
        };
        const contacts = f.id === 'contactEditForm'
          ? currentContacts.map(item => item.id === contact.id ? contact : item)
          : currentContacts.concat([contact]);
        await saveSiteSettings({ contacts: contacts });
        renderView(false);
        toast('Kontak person berhasil disimpan.');
      } catch (error) {
        toast(error.message);
      }
    } else if (f.id === 'reportSignatoriesForm') {
      if (sessionRole !== 'admin') { toast('Hanya admin yang dapat mengubah nama penandatangan.'); return; }
      try {
        await saveSiteSettings({
          bendahara: $('#reportTreasurer').value.trim(),
          ketuaPanitia: $('#reportChair').value.trim()
        });
        renderView(false);
        toast('Nama penandatangan laporan berhasil disimpan.');
      } catch (error) {
        toast(error.message);
      }
    } else if (f.id === 'activityForm') {
      const rows = activities();
      rows.push({ tahun: $('#aTahun').value, nama: $('#aNama').value.trim(), status: 'Tersimpan' });
      saveList(ACTIVITY_KEY, rows);
      renderView(false);
      toast('Kegiatan tersimpan');
    } else if (f.id === 'financeForm') {
      try {
        await BALAPApi.addFinance({
          type: $('#fJenis').value,
          date: $('#fTanggal').value,
          amount: Number($('#fJumlah').value),
          description: $('#fKet').value.trim()
        });
        await loadRouteData('kas');
        f.reset();
        renderView(false);
        renderChrome();
        toast('Transaksi tersimpan ke database');
      } catch (error) {
        toast(error.message);
      }
    } else if (f.id === 'saleForm') {
      try {
        await BALAPApi.addSale({
          date: $('#saleDate').value,
          code: $('#salePitStop').value,
          rupiah: Number($('#saleRupiah').value),
          voucher: Number($('#saleVoucher').value),
          qris: Number($('#saleQris').value)
        });
        await loadRouteData('data-bazar');
        f.reset();
        renderView(false);
        toast('Rekap penjualan tersimpan di Supabase');
      } catch (error) {
        toast(error.message);
      }
    } else if (f.id === 'garapForm') {
      try {
        await BALAPApi.addGarap({
          date: $('#g-date').value,
          ps1: Number($('#g-ps1').value),
          ps2: Number($('#g-ps2').value),
          ps3Anak: Number($('#g-ps3Anak').value),
          ps3Seragam: Number($('#g-ps3Seragam').value),
          ps3Cowok: Number($('#g-ps3Cowok').value),
          ps3Religi: Number($('#g-ps3Religi').value),
          ps3Lainnya: Number($('#g-ps3Lainnya').value),
          ps4: Number($('#g-ps4').value),
          ps5: Number($('#g-ps5').value),
          boxPs4: Number($('#g-boxPs4').value)
        });
        await loadRouteData('data-bazar');
        f.reset();
        renderView(false);
        toast('Rekap garap tersimpan di Supabase');
      } catch (error) {
        toast(error.message);
      }
    } else if (f.id === 'distributionForm') {
      try {
        await BALAPApi.addDistribution({
          recipient: $('#pPenerima').value.trim(),
          date: $('#pTanggal').value || null,
          amount: Number($('#pJumlah').value),
          description: $('#pKet').value.trim()
        });
        await loadRouteData('penyaluran');
        f.reset();
        renderView(false);
        toast('Penyaluran tersimpan ke database');
      } catch (error) {
        toast(error.message);
      }
    } else if (f.id === 'userForm') {
      try {
        await BALAPApi.addUser({
          email: $('#uEmail').value.trim(),
          username: $('#uUsername').value.trim(),
          role: $('#uRole').value
        });
        await loadRouteData('pengaturan');
        f.reset();
        renderView(false);
        toast('Undangan terkirim ke email panitia.');
      } catch (error) {
        toast(error.message);
      }
    }
  });

  window.addEventListener('hashchange', () => { $('.app').classList.remove('nav-open'); renderRoute(true); });

  window.addEventListener('storage', e => {
    if (e.key !== CHAT_KEY) return;
    const before = parseInt(document.body.getAttribute('data-unread') || '0', 10);
    const now = unread(role);
    document.body.setAttribute('data-unread', now);
    if (role === 'panitia' && now > before) toast('Pertanyaan baru dari pengunjung');
    if (role === 'pengunjung' && now > before) toast('Panitia membalas pertanyaanmu');
    renderChrome();
    if (route() === 'pertanyaan') { chatRead('panitia'); renderView(false); }
    renderChat();
  });

  /* ---------- Mulai ---------- */
  async function initialize() {
    $('#view').innerHTML = '<section class="card" role="status" aria-live="polite"><p class="empty">Memuat sesi dan data BALAP...</p></section>';
    if (location.protocol === 'file:') {
      setupRequired = false;
    } else {
      try {
        const session = await BALAPApi.session();
        setupRequired = session.setup_required;
        invitePending = session.invite_pending;
        pendingInviteUsername = invitePending && session.user ? session.user.username : '';
        if (session.authenticated && session.user) {
          sessionRole = session.user.role;
          sessionUserId = session.user.id;
          role = 'panitia';
        }
      } catch (error) {
        toast(error.message);
      }
    }
    document.body.setAttribute('data-unread', unread(role));
    if (invitePending) location.hash = '#/login';
    else if (!location.hash) location.hash = '#/' + home();
    await renderRoute(false);
    if (role === 'panitia' && unread('panitia')) toast(unread('panitia') + ' pertanyaan baru dari pengunjung');
  }
  initialize();
})();
