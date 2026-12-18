-- ACADOVA database (MySQL / MariaDB). Tables follow the ER diagram in D2.

CREATE DATABASE IF NOT EXISTS acadova CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE acadova;

DROP TABLE IF EXISTS bookings;
DROP TABLE IF EXISTS consultation_slots;
DROP TABLE IF EXISTS students;
DROP TABLE IF EXISTS lecturers;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  user_id       INT AUTO_INCREMENT PRIMARY KEY,
  login_id      VARCHAR(20)  NOT NULL UNIQUE,   -- matric number (student) or staff ID (lecturer)
  full_name     VARCHAR(100) NOT NULL,
  email         VARCHAR(100),
  password_hash VARCHAR(255) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE students (
  user_id   INT PRIMARY KEY,
  matric_no VARCHAR(20) NOT NULL UNIQUE,
  FOREIGN KEY (user_id) REFERENCES users(user_id)
) ENGINE=InnoDB;

CREATE TABLE lecturers (
  user_id     INT PRIMARY KEY,
  staff_id    VARCHAR(20) NOT NULL UNIQUE,
  office_room VARCHAR(50),
  FOREIGN KEY (user_id) REFERENCES users(user_id)
) ENGINE=InnoDB;

CREATE TABLE consultation_slots (
  slot_id     INT AUTO_INCREMENT PRIMARY KEY,
  lecturer_id INT  NOT NULL,
  slot_date   DATE NOT NULL,
  start_time  TIME NOT NULL,
  end_time    TIME NOT NULL,
  location    VARCHAR(100) NULL,
  slot_status ENUM('Available','Booked') NOT NULL DEFAULT 'Available',
  FOREIGN KEY (lecturer_id) REFERENCES lecturers(user_id)
) ENGINE=InnoDB;

CREATE TABLE bookings (
  booking_id INT AUTO_INCREMENT PRIMARY KEY,
  slot_id    INT NOT NULL,
  student_id INT NOT NULL,
  purpose    VARCHAR(300) NOT NULL,
  status     ENUM('Pending','Approved','Rejected','Completed','Cancelled') NOT NULL DEFAULT 'Pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (slot_id)    REFERENCES consultation_slots(slot_id),
  FOREIGN KEY (student_id) REFERENCES students(user_id)
) ENGINE=InnoDB;

-- ---------- Sample data (password for every account: password123) ----------
INSERT INTO users (user_id, login_id, full_name, email, password_hash) VALUES
 (1, '312754', 'Siti Hajar binti Ismail','312754@student.uum.edu.my',
 '$2y$10$j6QFfPiGgEF6u6oWfGMu8.HNPGM3gVCCMtQVPwnzeN6i.Y

 