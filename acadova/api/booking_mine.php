
<?php
// FR-05: a student views their own consultation requests
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../config/helpers.php';

require_method('GET');
$me = require_role('student');

$sql = "SELECT b.booking_id, u.full_name AS lecturer, s.slot_date,
               TIME_FORMAT(s.start_time, '%H:%i') AS start_time,
               TIME_FORMAT(s.end_time, '%H:%i') AS end_time,
               s.location, b.purpose, b.consultation_type, b.status
        FROM bookings b
        JOIN consultation_slots s ON s.slot_id = b.slot_id
        JOIN users u ON u.user_id = s.lecturer_id
        WHERE b.student_id = ?
        ORDER BY b.booking_id DESC";
$stmt = $pdo->prepare($sql);
$stmt->execute([$me['userId']]);

send_json($stmt->fetchAll());
