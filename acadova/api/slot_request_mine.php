
<?php
// Get all slot requests submitted by the logged-in student
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../config/helpers.php';

require_method('GET');
$me = require_role('student');

$sql = "SELECT sr.request_id,
               u.full_name AS lecturer,
               l.staff_id,
               sr.preferred_date,
               TIME_FORMAT(sr.start_time, '%H:%i') AS start_time,
               TIME_FORMAT(sr.end_time, '%H:%i') AS end_time,
               sr.consultation_type,
               sr.purpose,
               sr.status,
               sr.created_at,
               sr.slot_id
        FROM slot_requests sr
        JOIN users u ON u.user_id = sr.lecturer_id
        JOIN lecturers l ON l.user_id = sr.lecturer_id
        WHERE sr.student_id = ?
        ORDER BY sr.created_at DESC";

$stmt = $pdo->prepare($sql);
$stmt->execute([$me['userId']]);

send_json($stmt->fetchAll());
