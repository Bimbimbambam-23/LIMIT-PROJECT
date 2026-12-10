SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";

CREATE TABLE `jadwal` (
  `id` int(11) NOT NULL,
  `ruangan_id` int(11) NOT NULL,
  `user_id` int(11) DEFAULT NULL,
  `nama_kelas` varchar(100) NOT NULL,
  `tanggal` date NOT NULL,
  `jam_mulai` time NOT NULL,
  `jam_selesai` time NOT NULL,
  `status` enum('aktif','dibatalkan') DEFAULT 'aktif',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
);

INSERT INTO `jadwal` (`id`, `ruangan_id`, `user_id`, `nama_kelas`, `tanggal`, `jam_mulai`, `jam_selesai`, `status`, `created_at`) VALUES
(1, 1, 2, 'Praktikum Jaringan Komputer', '2026-12-02', '08:00:00', '10:00:00', 'aktif', '2026-12-01 04:52:40'),
(2, 1, 2, '3B TRKJ', '2026-12-04', '08:00:00', '10:00:00', 'dibatalkan', '2026-12-03 05:11:46'),
(3, 1, 2, '3B TRKJ', '2026-12-03', '13:30:00', '15:00:00', 'dibatalkan', '2026-12-03 05:18:44'),
(4, 2, 2, '3B TRKJ', '2026-12-04', '08:00:00', '08:05:00', 'dibatalkan', '2026-12-03 06:13:45'),
(5, 3, 2, '3B TRKJ', '2026-12-03', '14:17:00', '14:18:00', 'dibatalkan', '2026-12-03 06:16:02'),
(6, 3, 2, '3B TRKJ', '2026-12-03', '13:00:00', '16:00:00', 'dibatalkan', '2026-12-03 06:17:22'),
(7, 4, 2, '3B TRKJ', '2026-12-04', '15:30:00', '17:00:00', 'aktif', '2026-12-03 07:27:54'),
(8, 3, 2, '3B TRKJ', '2026-12-03', '15:30:00', '17:00:00', 'aktif', '2026-12-03 07:28:26'),
(9, 2, 2, '3B TRKJ', '2026-12-03', '13:30:00', '15:30:00', 'aktif', '2026-12-03 07:29:12');

CREATE TABLE `log_aktivitas` (
  `id` int(11) NOT NULL,
  `ruangan_id` int(11) DEFAULT NULL,
  `aktivitas` varchar(255) NOT NULL,
  `sumber` enum('website','iot','sistem') NOT NULL,
  `waktu` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `ruangan` (
  `id` int(11) NOT NULL,
  `kode` varchar(10) NOT NULL,
  `nama_ruangan` varchar(100) NOT NULL,
  `lokasi` varchar(100) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO `ruangan` (`id`, `kode`, `nama_ruangan`, `lokasi`, `created_at`) VALUES
(1, '1', 'Lab Linus Torvalds', NULL, '2026-11-24 04:41:11'),
(2, '2', 'Al-Jazari', NULL, '2026-11-24 04:41:11'),
(3, '3', 'Al Biruni', NULL, '2026-11-24 04:41:11'),
(4, '4', 'Al-Khawarizmi', NULL, '2026-11-24 04:41:11'),
(5, '5', 'Lab Steve Jobs', NULL, '2026-11-24 04:41:11'),
(6, '6', 'Lab Bill Gates', NULL, '2026-11-24 04:41:11'),
(7, '7', 'Al-Jazari Tengah', NULL, '2026-11-24 04:41:11'),
(8, '8', 'Lab Python', NULL, '2026-11-24 04:41:11'),
(9, '9', 'Lab Dennis Ritchie', NULL, '2026-11-24 04:41:11'),
(10, '10', 'Lab PHP', NULL, '2026-11-24 04:41:11'),
(11, '11', 'Aula GTI', NULL, '2026-11-24 04:41:11');

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `nama` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` enum('mahasiswa','dosen','admin') DEFAULT 'mahasiswa',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO `users` (`id`, `nama`, `email`, `password`, `role`, `created_at`) VALUES
(1, 'Hadi', 'emailkampus@politala.ac.id', '$2y$10$xhWzzvSlM/SeUp50t7z/wu1PSbkgmj24OiSYfQYXy2toSrDRVDNni', 'mahasiswa', '2026-11-24 07:19:33'),
(2, 'luxy', 'emailkampus1@politala.ac.id', '$2y$10$Zmvlbv4knioidKXMM9sZpOxvGNa6Y9w86dZsDOlOz/6xQMkbX0GbK', 'mahasiswa', '2026-11-26 03:12:58');

ALTER TABLE `jadwal`
  ADD PRIMARY KEY (`id`),
  ADD KEY `ruangan_id` (`ruangan_id`),
  ADD KEY `user_id` (`user_id`);

ALTER TABLE `log_aktivitas`
  ADD PRIMARY KEY (`id`),
  ADD KEY `ruangan_id` (`ruangan_id`);

ALTER TABLE `ruangan`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `kode` (`kode`);

ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`);

ALTER TABLE `jadwal`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

ALTER TABLE `log_aktivitas`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

ALTER TABLE `ruangan`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=12;

ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

ALTER TABLE `jadwal`
  ADD CONSTRAINT `jadwal_ibfk_1` FOREIGN KEY (`ruangan_id`) REFERENCES `ruangan` (`id`),
  ADD CONSTRAINT `jadwal_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`);

ALTER TABLE `log_aktivitas`
  ADD CONSTRAINT `log_aktivitas_ibfk_1` FOREIGN KEY (`ruangan_id`) REFERENCES `ruangan` (`id`);
COMMIT;