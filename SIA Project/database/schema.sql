CREATE DATABASE IF NOT EXISTS museum_booking
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE museum_booking;

CREATE TABLE IF NOT EXISTS admins (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(80) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_login_at DATETIME NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS schedule_locks (
    visit_date DATE PRIMARY KEY,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS bookings (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    reference_no VARCHAR(32) NOT NULL UNIQUE,
    category ENUM('Local', 'Foreign') NOT NULL,
    organization_name VARCHAR(180) NOT NULL,
    organizer_name VARCHAR(140) NOT NULL,
    visitor_count SMALLINT UNSIGNED NOT NULL,
    bus_count SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    visit_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    status ENUM('Pending', 'Confirmed', 'Cancelled', 'Completed') NOT NULL DEFAULT 'Pending',
    admin_notes VARCHAR(500) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_bookings_visit_date (visit_date),
    INDEX idx_bookings_status (status),
    INDEX idx_bookings_date_time (visit_date, start_time),
    INDEX idx_bookings_org (organization_name)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS booking_status_history (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    booking_id BIGINT UNSIGNED NOT NULL,
    old_status VARCHAR(20) NULL,
    new_status VARCHAR(20) NOT NULL,
    changed_by BIGINT UNSIGNED NULL,
    note VARCHAR(500) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_history_booking FOREIGN KEY (booking_id)
        REFERENCES bookings(id) ON DELETE CASCADE,
    CONSTRAINT fk_history_admin FOREIGN KEY (changed_by)
        REFERENCES admins(id) ON DELETE SET NULL,
    INDEX idx_history_booking (booking_id, created_at)
) ENGINE=InnoDB;

-- Default staff sign-in account: username "root", password "1234".
INSERT INTO admins (username, password_hash)
VALUES ('root', '$2y$10$NYvY6Zlt5ugtG35YVfkPA.338AE5XsHLhpQyeDiU23zvv9GCid736')
ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash);
