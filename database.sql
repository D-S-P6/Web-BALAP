-- Skema MySQL untuk Laragon dan MySQL Workbench. Tidak menyisipkan data acara.

CREATE DATABASE IF NOT EXISTS balap
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE balap;

CREATE TABLE IF NOT EXISTS acara (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nama VARCHAR(150) NOT NULL,
    penyelenggara VARCHAR(150),
    slogan VARCHAR(200),
    tahun SMALLINT UNSIGNED,
    tanggal_mulai DATE,
    tanggal_selesai DATE,
    lokasi VARCHAR(255),
    jam_buka TIME,
    jam_tutup TIME,
    data_contoh BOOLEAN NOT NULL DEFAULT FALSE,
    dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS pit_stop (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    acara_id INT UNSIGNED NOT NULL,
    kode VARCHAR(20) NOT NULL,
    nama VARCHAR(100) NOT NULL,
    isi VARCHAR(150),
    warna VARCHAR(20),
    deskripsi TEXT,
    PRIMARY KEY (id),
    UNIQUE KEY uq_pit_stop_acara_kode (acara_id, kode),
    CONSTRAINT fk_pit_stop_acara
        FOREIGN KEY (acara_id) REFERENCES acara(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS kategori (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    pit_stop_id INT UNSIGNED NOT NULL,
    nama VARCHAR(100) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_kategori_pit_stop_nama (pit_stop_id, nama),
    CONSTRAINT fk_kategori_pit_stop
        FOREIGN KEY (pit_stop_id) REFERENCES pit_stop(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS stok_karung (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    pit_stop_id INT UNSIGNED NOT NULL,
    jumlah_masuk INT UNSIGNED NOT NULL DEFAULT 0,
    jumlah_terbuka INT UNSIGNED NOT NULL DEFAULT 0,
    diperbarui_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_stok_karung_pit_stop (pit_stop_id),
    CONSTRAINT fk_stok_karung_pit_stop
        FOREIGN KEY (pit_stop_id) REFERENCES pit_stop(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS pendapatan (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    pit_stop_id INT UNSIGNED NOT NULL,
    tanggal DATE NOT NULL,
    jumlah BIGINT UNSIGNED NOT NULL,
    catatan TEXT,
    dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_pendapatan_pit_stop_tanggal (pit_stop_id, tanggal),
    CONSTRAINT fk_pendapatan_pit_stop
        FOREIGN KEY (pit_stop_id) REFERENCES pit_stop(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS transaksi_kas (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    acara_id INT UNSIGNED NOT NULL,
    jenis ENUM('saldo_awal', 'donasi', 'operasional', 'lainnya') NOT NULL,
    tanggal DATE NOT NULL,
    keterangan VARCHAR(255) NOT NULL,
    jumlah BIGINT UNSIGNED NOT NULL,
    sumber VARCHAR(150),
    dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_transaksi_kas_acara
        FOREIGN KEY (acara_id) REFERENCES acara(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS penyaluran (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    acara_id INT UNSIGNED NOT NULL,
    penerima VARCHAR(200) NOT NULL,
    jumlah BIGINT UNSIGNED NOT NULL,
    keterangan TEXT,
    warna VARCHAR(20),
    tanggal DATE,
    dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_penyaluran_acara
        FOREIGN KEY (acara_id) REFERENCES acara(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS berita (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    acara_id INT UNSIGNED NOT NULL,
    label VARCHAR(50),
    judul VARCHAR(200) NOT NULL,
    isi TEXT NOT NULL,
    tanggal_publikasi DATETIME,
    dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_berita_acara
        FOREIGN KEY (acara_id) REFERENCES acara(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS kontak_panitia (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    acara_id INT UNSIGNED NOT NULL,
    pit_stop_id INT UNSIGNED,
    nama VARCHAR(150) NOT NULL,
    peran VARCHAR(100) NOT NULL,
    whatsapp VARCHAR(30),
    urutan INT UNSIGNED NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    CONSTRAINT fk_kontak_panitia_acara
        FOREIGN KEY (acara_id) REFERENCES acara(id),
    CONSTRAINT fk_kontak_panitia_pit_stop
        FOREIGN KEY (pit_stop_id) REFERENCES pit_stop(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS info_posko (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    acara_id INT UNSIGNED NOT NULL,
    nama VARCHAR(150),
    alamat TEXT,
    jam_operasional VARCHAR(150),
    nama_kontak VARCHAR(150),
    whatsapp VARCHAR(30),
    PRIMARY KEY (id),
    UNIQUE KEY uq_info_posko_acara (acara_id),
    CONSTRAINT fk_info_posko_acara
        FOREIGN KEY (acara_id) REFERENCES acara(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS rekening_donasi (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    acara_id INT UNSIGNED NOT NULL,
    nama_bank VARCHAR(100) NOT NULL,
    nomor_rekening VARCHAR(50) NOT NULL,
    atas_nama VARCHAR(150) NOT NULL,
    aktif BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (id),
    CONSTRAINT fk_rekening_donasi_acara
        FOREIGN KEY (acara_id) REFERENCES acara(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS donatur (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    acara_id INT UNSIGNED NOT NULL,
    nama VARCHAR(150),
    kontak VARCHAR(100),
    email VARCHAR(190),
    anonim BOOLEAN NOT NULL DEFAULT FALSE,
    dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_donatur_acara
        FOREIGN KEY (acara_id) REFERENCES acara(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS pertanyaan (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    acara_id INT UNSIGNED NOT NULL,
    nama_pengirim VARCHAR(150),
    kontak VARCHAR(100),
    pesan TEXT NOT NULL,
    status ENUM('baru', 'diproses', 'selesai') NOT NULL DEFAULT 'baru',
    dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_pertanyaan_acara
        FOREIGN KEY (acara_id) REFERENCES acara(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS pengguna (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nama VARCHAR(150) NOT NULL,
    username VARCHAR(50) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    peran ENUM('admin', 'panitia') NOT NULL DEFAULT 'panitia',
    aktif BOOLEAN NOT NULL DEFAULT TRUE,
    dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_pengguna_username (username)
) ENGINE=InnoDB;

