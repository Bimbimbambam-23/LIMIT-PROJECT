<?php
// Hanya bisa dibuka dari komputer server
if (!in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true)) { http_response_code(404); exit; }
require_once __DIR__ . '/config/database.php';
echo 'KONEKSI DATABASE BERHASIL!';
