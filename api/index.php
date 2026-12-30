<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$isHttps = !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';
session_set_cookie_params([
    'httponly' => true,
    'secure' => $isHttps,
    'samesite' => 'Lax',
    'path' => '/',
]);
session_start();

function respond(int $status, array $data): void
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function body(): array
{
    $data = json_decode(file_get_contents('php://input'), true);
    if (!is_array($data)) {
        respond(400, ['error' => 'Format permintaan tidak valid.']);
    }
    return $data;
}

function db(): PDO
{
    static $pdo;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $configPath = __DIR__ . '/config.local.php';
    if (!is_file($configPath)) {
        respond(503, ['error' => 'Konfigurasi database belum dibuat. Salin api/config.example.php menjadi api/config.local.php.']);
    }
    $config = require $configPath;
    $dsn = sprintf(
        'mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4',
        $config['host'],
        $config['port'],
        $config['database']
    );
    try {
        $pdo = new PDO($dsn, $config['username'], $config['password'], [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
    } catch (PDOException $error) {
        error_log('BALAP database connection failed: ' . $error->getMessage());
        respond(503, ['error' => 'Koneksi database gagal. Periksa layanan MySQL dan api/config.local.php.']);
    }
    return $pdo;
}

function inputString(array $data, string $key, int $maxLength, bool $required = true): string
{
    $value = trim((string)($data[$key] ?? ''));
    if (($required && $value === '') || mb_strlen($value) > $maxLength) {
        respond(422, ['error' => 'Kolom ' . $key . ' wajib diisi dan maksimal ' . $maxLength . ' karakter.']);
    }
    return $value;
}

function inputUsername(array $data): string
{
    $username = strtolower(trim((string)($data['username'] ?? '')));
    if (!preg_match('/^[a-z0-9_-]{3,50}$/', $username)) {
        respond(422, ['error' => 'User harus 3–50 karakter dan hanya boleh memakai huruf, angka, garis bawah, atau tanda hubung.']);
    }
    return $username;
}

function requireStaff(): void
{
    if (empty($_SESSION['user']) || !in_array($_SESSION['user']['role'], ['admin', 'panitia'], true)) {
        respond(401, ['error' => 'Silakan masuk sebagai panitia untuk melakukan perubahan.']);
    }
}

function requireAdmin(): void
{
    if (empty($_SESSION['user']) || $_SESSION['user']['role'] !== 'admin') {
        respond(403, ['error' => 'Hanya admin yang dapat mengelola akun.']);
    }
}

function localRequest(): bool
{
    return in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true);
}

$action = $_GET['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

try {
    if ($action === 'auth' && $method === 'GET') {
        $count = (int)db()->query('SELECT COUNT(*) FROM pengguna')->fetchColumn();
        respond(200, [
            'authenticated' => !empty($_SESSION['user']),
            'user' => $_SESSION['user'] ?? null,
            'setup_required' => $count === 0,
        ]);
    }

    if ($action === 'setup' && $method === 'POST') {
        if (!localRequest()) {
            respond(403, ['error' => 'Pembuatan admin awal hanya diizinkan dari komputer ini.']);
        }
        $data = body();
        $username = inputUsername($data);
        $password = (string)($data['password'] ?? '');
        if (strlen($password) < 8) {
            respond(422, ['error' => 'Kata sandi minimal 8 karakter.']);
        }
        $pdo = db();
        $pdo->beginTransaction();
        if ((int)$pdo->query('SELECT COUNT(*) FROM pengguna')->fetchColumn() !== 0) {
            $pdo->rollBack();
            respond(409, ['error' => 'Admin awal sudah dibuat. Silakan masuk.']);
        }
        $statement = $pdo->prepare(
            'INSERT INTO pengguna (nama, username, password_hash, peran) VALUES (?, ?, ?, ?)'
        );
        $statement->execute([$username, $username, password_hash($password, PASSWORD_DEFAULT), 'admin']);
        $id = (int)$pdo->lastInsertId();
        $pdo->commit();
        session_regenerate_id(true);
        $_SESSION['user'] = ['id' => $id, 'name' => $username, 'username' => $username, 'role' => 'admin'];
        respond(201, ['user' => $_SESSION['user']]);
    }

    if ($action === 'login' && $method === 'POST') {
        $data = body();
        $username = inputUsername($data);
        $password = (string)($data['password'] ?? '');
        if ($password === '') {
            respond(422, ['error' => 'User dan kata sandi wajib diisi.']);
        }
        $statement = db()->prepare(
            'SELECT id, nama, username, password_hash, peran, aktif FROM pengguna WHERE username = ? LIMIT 1'
        );
        $statement->execute([$username]);
        $user = $statement->fetch();
        if (!$user || !(bool)$user['aktif'] || !password_verify($password, $user['password_hash'])) {
            respond(401, ['error' => 'Email atau kata sandi salah.']);
        }
        session_regenerate_id(true);
        $_SESSION['user'] = [
            'id' => (int)$user['id'],
            'name' => $user['nama'],
            'username' => $user['username'],
            'role' => $user['peran'],
        ];
        respond(200, ['user' => $_SESSION['user']]);
    }

    if ($action === 'users' && $method === 'GET') {
        requireAdmin();
        $rows = db()->query(
            'SELECT id, nama, username, peran, aktif FROM pengguna ORDER BY id'
        )->fetchAll();
        respond(200, ['items' => $rows]);
    }

    if ($action === 'users' && $method === 'POST') {
        requireAdmin();
        $data = body();
        $username = inputUsername($data);
        $role = $data['role'] ?? '';
        $password = (string)($data['password'] ?? '');
        if (!in_array($role, ['admin', 'panitia'], true)) {
            respond(422, ['error' => 'Peran akun tidak valid.']);
        }
        if (strlen($password) < 8) {
            respond(422, ['error' => 'Kata sandi minimal 8 karakter.']);
        }
        $statement = db()->prepare(
            'INSERT INTO pengguna (nama, username, password_hash, peran) VALUES (?, ?, ?, ?)'
        );
        try {
            $statement->execute([$username, $username, password_hash($password, PASSWORD_DEFAULT), $role]);
        } catch (PDOException $error) {
            if ($error->getCode() === '23000') {
                respond(409, ['error' => 'User tersebut sudah digunakan.']);
            }
            throw $error;
        }
        respond(201, ['id' => (int)db()->lastInsertId()]);
    }

    if ($action === 'logout' && $method === 'POST') {
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000, $params['path'], '', $params['secure'], $params['httponly']);
        }
        session_destroy();
        respond(200, ['ok' => true]);
    }

    if ($action === 'news' && $method === 'GET') {
        $rows = db()->query(
            'SELECT id, label, judul, isi, tanggal_publikasi AS tanggal
             FROM berita ORDER BY tanggal_publikasi DESC, id DESC'
        )->fetchAll();
        respond(200, ['items' => $rows]);
    }

    if ($action === 'news' && $method === 'POST') {
        requireStaff();
        $data = body();
        $label = inputString($data, 'label', 50);
        if (!in_array($label, ['Info', 'Pengumuman', 'Penting'], true)) {
            respond(422, ['error' => 'Label berita tidak dikenal.']);
        }
        $title = inputString($data, 'title', 200);
        $content = inputString($data, 'content', 400);
        $pdo = db();
        $eventId = (int)$pdo->query('SELECT id FROM acara ORDER BY id LIMIT 1')->fetchColumn();
        if (!$eventId) {
            respond(409, ['error' => 'Tambahkan data acara terlebih dahulu.']);
        }
        $statement = $pdo->prepare(
            'INSERT INTO berita (acara_id, label, judul, isi, tanggal_publikasi) VALUES (?, ?, ?, ?, NOW())'
        );
        $statement->execute([$eventId, $label, $title, $content]);
        respond(201, ['id' => (int)$pdo->lastInsertId()]);
    }

    if ($action === 'stock' && $method === 'GET') {
        $rows = db()->query(
            'SELECT p.id, p.kode, p.nama, p.isi, p.warna,
                    COALESCE(s.jumlah_masuk, 0) AS jumlah_masuk,
                    COALESCE(s.jumlah_terbuka, 0) AS jumlah_terbuka
             FROM pit_stop p
             LEFT JOIN stok_karung s ON s.pit_stop_id = p.id
             WHERE p.acara_id = (SELECT id FROM acara ORDER BY id LIMIT 1)
             ORDER BY p.kode'
        )->fetchAll();
        respond(200, ['items' => $rows]);
    }

    if ($action === 'stock' && $method === 'POST') {
        requireStaff();
        $data = body();
        $code = inputString($data, 'code', 20);
        $amount = filter_var($data['amount'] ?? null, FILTER_VALIDATE_INT);
        if ($amount === false || $amount < 1 || $amount > 200) {
            respond(422, ['error' => 'Jumlah karung harus antara 1 dan 200.']);
        }
        $pdo = db();
        $statement = $pdo->prepare(
            'SELECT id FROM pit_stop
             WHERE kode = ? AND acara_id = (SELECT id FROM acara ORDER BY id LIMIT 1)
             ORDER BY id LIMIT 1'
        );
        $statement->execute([$code]);
        $pitStopId = $statement->fetchColumn();
        if (!$pitStopId) {
            respond(404, ['error' => 'Pit Stop tidak ditemukan.']);
        }
        $statement = $pdo->prepare(
            'INSERT INTO stok_karung (pit_stop_id, jumlah_masuk, jumlah_terbuka)
             VALUES (?, ?, 0)
             ON DUPLICATE KEY UPDATE jumlah_masuk = jumlah_masuk + VALUES(jumlah_masuk)'
        );
        $statement->execute([(int)$pitStopId, $amount]);
        respond(201, ['ok' => true]);
    }

    if ($action === 'finance' && $method === 'GET') {
        $pdo = db();
        $rows = $pdo->query(
            'SELECT id, jenis, tanggal, keterangan, jumlah
             FROM transaksi_kas ORDER BY tanggal, id'
        )->fetchAll();
        $items = array_map(static function (array $row): array {
            $isExpense = $row['jenis'] === 'operasional';
            return [
                'id' => (int)$row['id'],
                'date' => $row['tanggal'],
                'description' => $row['keterangan'],
                'category' => $isExpense ? 'Operasional' : ($row['jenis'] === 'saldo_awal' ? 'Saldo awal' : 'Pemasukan'),
                'income' => $isExpense ? 0 : (int)$row['jumlah'],
                'expense' => $isExpense ? (int)$row['jumlah'] : 0,
            ];
        }, $rows);
        $sales = $pdo->query(
            'SELECT p.id, p.tanggal, p.jumlah, s.kode
             FROM pendapatan p
             INNER JOIN pit_stop s ON s.id = p.pit_stop_id
             ORDER BY p.tanggal, p.id'
        )->fetchAll();
        foreach ($sales as $sale) {
            $items[] = [
                'id' => 'sale-' . $sale['id'],
                'date' => $sale['tanggal'],
                'description' => 'Penjualan ' . $sale['kode'],
                'category' => 'Penjualan',
                'income' => (int)$sale['jumlah'],
                'expense' => 0,
            ];
        }
        usort($items, static function (array $left, array $right): int {
            return [$left['date'], (string)$left['id']] <=> [$right['date'], (string)$right['id']];
        });
        respond(200, ['items' => $items]);
    }

    if ($action === 'finance' && $method === 'POST') {
        requireStaff();
        $data = body();
        $type = $data['type'] ?? '';
        if (!in_array($type, ['income', 'expense'], true)) {
            respond(422, ['error' => 'Jenis transaksi tidak valid.']);
        }
        $amount = filter_var($data['amount'] ?? null, FILTER_VALIDATE_INT);
        if ($amount === false || $amount < 1) {
            respond(422, ['error' => 'Jumlah transaksi harus lebih dari nol.']);
        }
        $date = $data['date'] ?? '';
        $parsedDate = DateTime::createFromFormat('!Y-m-d', (string)$date);
        if (!$parsedDate || $parsedDate->format('Y-m-d') !== $date) {
            respond(422, ['error' => 'Tanggal transaksi tidak valid.']);
        }
        $description = inputString($data, 'description', 255);
        $pdo = db();
        $eventId = (int)$pdo->query('SELECT id FROM acara ORDER BY id LIMIT 1')->fetchColumn();
        if (!$eventId) {
            respond(409, ['error' => 'Tambahkan data acara terlebih dahulu.']);
        }
        $statement = $pdo->prepare(
            'INSERT INTO transaksi_kas (acara_id, jenis, tanggal, keterangan, jumlah, sumber)
             VALUES (?, ?, ?, ?, ?, ?)'
        );
        $statement->execute([
            $eventId,
            $type === 'expense' ? 'operasional' : 'lainnya',
            $date,
            $description,
            $amount,
            'Website',
        ]);
        respond(201, ['id' => (int)$pdo->lastInsertId()]);
    }

    if ($action === 'distribution' && $method === 'GET') {
        $rows = db()->query(
            'SELECT id, penerima, jumlah, keterangan, warna, tanggal
             FROM penyaluran ORDER BY tanggal DESC, id DESC'
        )->fetchAll();
        respond(200, ['items' => $rows]);
    }

    if ($action === 'distribution' && $method === 'POST') {
        requireStaff();
        $data = body();
        $recipient = inputString($data, 'recipient', 200);
        $description = inputString($data, 'description', 1000, false);
        $amount = filter_var($data['amount'] ?? null, FILTER_VALIDATE_INT);
        if ($amount === false || $amount < 1) {
            respond(422, ['error' => 'Jumlah penyaluran harus lebih dari nol.']);
        }
        $date = $data['date'] ?? null;
        if ($date !== null && $date !== '') {
            $parsedDate = DateTime::createFromFormat('!Y-m-d', (string)$date);
            if (!$parsedDate || $parsedDate->format('Y-m-d') !== $date) {
                respond(422, ['error' => 'Tanggal penyaluran tidak valid.']);
            }
        } else {
            $date = null;
        }
        $pdo = db();
        $eventId = (int)$pdo->query('SELECT id FROM acara ORDER BY id LIMIT 1')->fetchColumn();
        if (!$eventId) {
            respond(409, ['error' => 'Tambahkan data acara terlebih dahulu.']);
        }
        $statement = $pdo->prepare(
            'INSERT INTO penyaluran (acara_id, penerima, jumlah, keterangan, tanggal)
             VALUES (?, ?, ?, ?, ?)'
        );
        $statement->execute([$eventId, $recipient, $amount, $description, $date]);
        respond(201, ['id' => (int)$pdo->lastInsertId()]);
    }

    respond(404, ['error' => 'Aksi API tidak ditemukan.']);
} catch (Throwable $error) {
    error_log('BALAP API error: ' . $error->getMessage());
    respond(500, ['error' => 'Permintaan gagal diproses. Periksa konfigurasi dan log PHP.']);
}
