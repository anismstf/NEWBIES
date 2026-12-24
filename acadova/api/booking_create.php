
<?php
// FR-04, FR-12: a student requests a consultation for a slot, with a purpose
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../config/helpers.php';

require_method('POST');
$me = require_role('student');

$input = get_input();
$slotId = (int)($input['slotId'] ?? 0);
$purpose = trim($input['purpose'] ?? '');
$consultationType = $input['consultationType'] ?? '';

// Validation
if ($slotId == 0) {
    send_error('Please select a consultation slot.');
}
if ($purpose == '') {
    send_error('Please state the purpose of the consultation.');
}
if (strlen($purpose) > 300) {
    send_error('Purpose is too long (maximum 300 characters).');
}

// Check consultation type
if (!in_array($consultationType, ['Face-to-Face', 'Online'])) {
    send_error('Please select a valid consultation type.');
}

// Check that the slot exists
$stmt = $pdo->prepare('SELECT slot_id FROM consultation_slots WHERE slot_id = ?');
$stmt->execute([$slotId]);
if (!$stmt->fetch()) {
    send_error('Consultation slot not found.', 404);
}

// TODO (D4 - Modification 2): check here that the slot is still 'Available'.
// If it is not, show: "This consultation slot is no longer available."

// Save the booking (status is 'Pending' by default)
$stmt = $pdo->prepare('INSERT INTO bookings (slot_id, student_id, purpose, consultation_type) VALUES (?, ?, ?, ?)');
$stmt->execute([$slotId, $me['userId'], $purpose, $consultationType]);

// Mark the slot as Booked so other students cannot see it
$stmt = $pdo->prepare("UPDATE consultation_slots SET slot_status = 'Booked' WHERE slot_id = ?");
$stmt->execute([$slotId]);

send_json(['ok' => true], 201);
