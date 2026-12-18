<?php
// A lecturer sees all of their own slots (Available and Booked)
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../config/helpers.php';

require_method('GET');
$me = require_role('lecturer');

$sql = "SELECT slot_id, slot_date,
               TIME_FORMAT(start_time, '%H:%i') AS start_time,
               TIME_FORMAT(end_time, '%H:%i') AS end_time,
               location, slot_status
        FROM consultation_slots
        WHERE lecturer_id = ?
        ORDER BY slot_date, start_time";
$stmt = $pdo->prepare($sql);
$stmt->execute([$me['userId']]);

send_json($stmt->fetchAll());