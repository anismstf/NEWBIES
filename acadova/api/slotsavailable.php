<?php
// FR-03: a student sees the slots that are still Available (and not in the past)
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../config/helpers.php';

require_method('GET');
require_role('student');

$sql = "SELECT s.slot_id, u.full_name AS lecturer, s.slot_date,
               TIME_FORMAT(s.start_time, '%H:%i') AS start_time,
               TIME_FORMAT(s.end_time, '%H:%i') AS end_time,
               s.location
        FROM consultation_slots s
        JOIN users u ON u.user_id = s.lecturer_id
        WHERE s.slot_status = 'Available' AND s.slot_date >= ?
        ORDER BY s.slot_date, s.start_time";
$stmt = $pdo->prepare($sql);
$stmt->execute([date('Y-m-d')]);

send_json($stmt->fetchAll());
