/* BALAP - konfigurasi dasar dengan data donatur dari daftar BALAP. */

const BALAP = {
  organisasi: '',
  slogan: '',
  dataContoh: false,

  info: {
    tanggal: '',
    lokasi: '',
    jam: ''
  },

  pitstops: [
    { kode: 'PS1', nama: 'Pit Stop 1', isi: 'Pakaian', warna: '#B3001B', deskripsi: '' },
    { kode: 'PS2', nama: 'Pit Stop 2', isi: 'Pakaian dan jilbab', warna: '#0B4EA2', deskripsi: '' },
    { kode: 'PS3', nama: 'Pit Stop 3', isi: 'Pakaian dan perlengkapan rumah tangga', warna: '#F2B800', deskripsi: '' },
    { kode: 'PS4', nama: 'Pit Stop 4', isi: 'Barang selain tekstil', warna: '#15171A', deskripsi: '' },
    { kode: 'PS5', nama: 'Pit Stop 5', isi: 'Barang pilihan', warna: '#1C7C45', deskripsi: '' }
  ],

  kategoriPS4: [],
  karung: {
    PS1: { masuk: 0 },
    PS2: { masuk: 0 },
    PS3: { masuk: 0 },
    PS4: { masuk: 0 },
    PS5: { masuk: 0 }
  },
  pendapatanPS: {
    PS1: [0, 0],
    PS2: [0, 0],
    PS3: [0, 0],
    PS4: [0, 0],
    PS5: [0, 0]
  },
  donasiQris: 0,
  saldoAwal: 0,
  pendapatanTahunLalu: [],
  tahunIni: 2026,
  operasional: [],
  penyaluran: [],
  berita: [],
  kontak: [],
  posko: {
    nama: '',
    alamat: '',
    jam: '',
    kontak: '',
    wa: ''
  },
  donasi: {
    atasNama: '',
    bank: '',
    rekening: ''
  },
  logistik: {
    title: 'Donatur Logistik BALAP 15 - 2026',
    periode: '7 & 8 November 2026',
    entries: [
      { hari: 'Day 1', tanggal: 'Sabtu, 7 November 2026', kategori: 'Maincourse', barang: 'Breakfast - Nasi Kuning', donatur: 'Indri' },
      { hari: 'Day 1', tanggal: 'Sabtu, 7 November 2026', kategori: 'Maincourse', barang: 'Lunch', donatur: 'Pawon Iteung' },
      { hari: 'Day 1', tanggal: 'Sabtu, 7 November 2026', kategori: 'Snacks & Dessert', barang: 'Onde2', donatur: 'Lenny' },
      { hari: 'Day 1', tanggal: 'Sabtu, 7 November 2026', kategori: 'Snacks & Dessert', barang: 'Lonmi', donatur: 'Rika' },
      { hari: 'Day 1', tanggal: 'Sabtu, 7 November 2026', kategori: 'Snacks & Dessert', barang: 'Tahu Isi', donatur: 'Rima' },
      { hari: 'Day 1', tanggal: 'Sabtu, 7 November 2026', kategori: 'Snacks & Dessert', barang: 'Puding', donatur: 'Dini' },
      { hari: 'Day 1', tanggal: 'Sabtu, 7 November 2026', kategori: 'Snacks & Dessert', barang: 'Buah Semangka', donatur: 'Rima' },
      { hari: 'Day 1', tanggal: 'Sabtu, 7 November 2026', kategori: 'Snacks & Dessert', barang: 'Kerupuk & Macaroni', donatur: 'Tri' },
      { hari: 'Day 1', tanggal: 'Sabtu, 7 November 2026', kategori: 'Snacks & Dessert', barang: 'Pukis', donatur: 'Afi' },
      { hari: 'Day 1', tanggal: 'Sabtu, 7 November 2026', kategori: 'Snacks & Dessert', barang: 'Donat Gula', donatur: 'Winie (Nana Kitchen)' },
      { hari: 'Day 1', tanggal: 'Sabtu, 7 November 2026', kategori: 'Drinks', barang: 'Baba Water Free Load', donatur: 'Indri' },
      { hari: 'Day 1', tanggal: 'Sabtu, 7 November 2026', kategori: 'Drinks', barang: 'Teh Bandulan', donatur: 'Ninol' },
      { hari: 'Day 1', tanggal: 'Sabtu, 7 November 2026', kategori: 'Drinks', barang: 'Es Jeruk', donatur: 'Ninol' },
      { hari: 'Day 1', tanggal: 'Sabtu, 7 November 2026', kategori: 'Drinks', barang: 'Es Teh Solo', donatur: 'Fera' },
      { hari: 'Day 2', tanggal: 'Minggu, 8 November 2026', kategori: 'Maincourse', barang: 'Breakfast - Nasi Uduk', donatur: 'Aida' },
      { hari: 'Day 2', tanggal: 'Minggu, 8 November 2026', kategori: 'Maincourse', barang: 'Lunch - Naspad', donatur: 'Rika' },
      { hari: 'Day 2', tanggal: 'Minggu, 8 November 2026', kategori: 'Snacks', barang: 'Buah Semangka', donatur: 'Rima' },
      { hari: 'Day 2', tanggal: 'Minggu, 8 November 2026', kategori: 'Snacks', barang: 'Bolu Kukus', donatur: 'Rima' },
      { hari: 'Day 2', tanggal: 'Minggu, 8 November 2026', kategori: 'Snacks', barang: 'Ketapang', donatur: 'Lenny' },
      { hari: 'Day 2', tanggal: 'Minggu, 8 November 2026', kategori: 'Snacks', barang: 'Rujak Bebek', donatur: 'Dini' },
      { hari: 'Day 2', tanggal: 'Minggu, 8 November 2026', kategori: 'Snacks', barang: 'Kopi', donatur: 'Indah' },
      { hari: 'Day 2', tanggal: 'Minggu, 8 November 2026', kategori: 'Snacks', barang: 'Buah Jeruk & Pisang', donatur: 'Rima' },
      { hari: 'Day 2', tanggal: 'Minggu, 8 November 2026', kategori: 'Snacks', barang: 'Rujak buah', donatur: 'Etty' },
      { hari: 'Day 2', tanggal: 'Minggu, 8 November 2026', kategori: 'Drinks', barang: 'Free Load Baba Water', donatur: 'Indri' },
      { hari: 'Day 2', tanggal: 'Minggu, 8 November 2026', kategori: 'Drinks', barang: 'Teh Bandulan', donatur: 'Ninol' },
      { hari: 'Day 2', tanggal: 'Minggu, 8 November 2026', kategori: 'Drinks', barang: 'Fresh Drink ISOPLUS', donatur: 'Ninol' },
      { hari: 'Day 2', tanggal: 'Minggu, 8 November 2026', kategori: 'Drinks', barang: 'Es Teh Solo', donatur: 'Fera' },
      { hari: 'Day 2', tanggal: 'Minggu, 8 November 2026', kategori: 'Drinks', barang: 'Es Kelapa', donatur: 'Wia' }
    ]
  }
};
