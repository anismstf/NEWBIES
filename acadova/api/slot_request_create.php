
<?php
// Student submits a request for a new consultation slot
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../config/helpers.php';

require_method('POST');
$me = require_role('student');

$input = get_input();

$lecturerId = (int)($input['lecturerId'] ?? 0);
$date = $input['date'] ?? '';
$start = $input['startTime'] ?? '';
$end = $input['endTime'] ?? '';
$type = $input['consultationType'] ?? 'Face-to-Face';
$purpose = trim($input['purpose'] ?? '');

// Validate the form
if ($lecturerId == 0 || $date == '' || $start == '' || $end == '' || $purpose == '') {
    send_error('Please complete all required fields.');
}

if (!in_array($type, ['Face-to-Face', 'Online'])) {
    send_error('Invalid consultation type.');
}

if (strtotime($date) === false ||
    strtotime($start) === false ||
    strtotime($end) === false) {
    send_error('Please enter a valid date and time.');
}

if ($date < date('Y-m-d')) {
    send_error('Preferred date cannot be in the past.');
}

if ($end <= $start) {
    send_error('End time must be later than start time.');
}

if (strlen($purpose) > 300) {
    send_error('Purpose is too long (maximum 300 characters).');
}

// Check that the selected lecturer exists
$stmt = $pdo->prepare('SELECT user_id FROM lecturers WHERE user_id = ?');
$stmt->execute([$lecturerId]);

if (!$stmt->fetch()) {
    send_error('Lecturer not found.', 404);
}

// Check for overlapping existing consultation slots
$stmt = $pdo->prepare("SELECT slot_id
                       FROM consultation_slots
                       WHERE lecturer_id = ?
                       AND slot_date = ?
                       AND slot_status = 'Available'
                       AND start_time < ?
                       AND end_time > ?");
$stmt->execute([$lecturerId, $date, $end, $start]);

if ($stmt->fetch()) {
    send_error('This time conflicts with an existing consultation slot.', 409);
}

// Save the new slot request
$stmt = $pdo->prepare("INSERT INTO slot_requests
                       (student_id, lecturer_id, preferred_date,
                        start_time, end_time, consultation_type, purpose)
                       VALUES (?, ?, ?, ?, ?, ?, ?)");

$stmt->execute([
    $me['userId'],
    $lecturerId,
    $date,
    $start,
    $end,
    $type,
    $purpose
]);

send_json(['ok' => true], 201);
