<?php
// FR-07: a lecturer publishes a new consultation slot
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../config/helpers.php';

require_method('POST');
$me = require_role('lecturer');

$input = get_input();
$date = $input['date'] ?? '';
$start = $input['startTime'] ?? '';
$end = $input['endTime'] ?? '';
$location = trim($input['location'] ?? '');

// Validation
if ($date == '' || $start == '' || $end == '') {
    send_error('Please enter the date, start time and end time.');
}
if (strtotime($date) === false || strtotime($start) === false || strtotime($end) === false) {
    send_error('Please enter a valid date and time.');
}
if ($date < date('Y-m-d')) {
    send_error('The date cannot be in the past.');
}
if ($end <= $start) {
    send_error('End time must be later than start time.');
}
if (strlen($location) > 100) {
    send_error('Location is too long (maximum 100 characters).');
}

// A lecturer cannot have two slots that overlap on the same day
$stmt = $pdo->prepare('SELECT slot_id FROM consultation_slots
                       WHERE lecturer_id = ? AND slot_date = ? AND start_time < ? AND end_time > ?');
$stmt->execute([$me['userId'], $date, $end, $start]);
if ($stmt->fetch()) {
    send_error('This time overlaps with another slot you created.', 409);
}

// Save the new slot
if ($location == '') {
    $location = null;
}
$stmt = $pdo->prepare('INSERT INTO consultation_slots (lecturer_id, slot_date, start_time, end_time, location)
                       VALUES (?, ?, ?, ?, ?)');
$stmt->execute([$me['userId'], $date, $start, $end, $location]);

send_json(['ok' => true], 201);

