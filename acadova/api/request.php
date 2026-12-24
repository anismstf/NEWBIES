<?php
// FR-08: a lecturer views the requests made on their slots (Pending first)
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../config/helpers.php';

require_method('GET');
$me = require_role('lecturer');

$sql = "SELECT b.booking_id, u.full_name AS student, st.matric_no, s.slot_date,
               TIME_FORMAT(s.start_time, '%H:%i') AS start_time,
               TIME_FORMAT(s.end_time, '%H:%i') AS end_time,
               s.location, b.consultation_type, b.purpose, b.status,
               b.meeting_link
        FROM bookings b
        JOIN consultation_slots s ON s.slot_id = b.slot_id
        JOIN users u ON u.user_id = b.student_id
        JOIN students st ON st.user_id = b.student_id
        WHERE s.lecturer_id = ?
        ORDER BY (b.status = 'Pending') DESC, s.slot_date, s.start_time";

$stmt = $pdo->prepare($sql);
$stmt->execute([$me['userId']]);

send_json($stmt->fetchAll());
