
<?php
// Mark an approved consultation as completed.
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../config/helpers.php';

require_method('POST');
$me = require_role('lecturer');

$input = get_input();
$bookingId = (int)($input['id'] ?? 0);

if ($bookingId <= 0) {
    send_error('Invalid booking ID.', 400);
}

$stmt = $pdo->prepare("
    UPDATE bookings b
    JOIN consultation_slots s ON s.slot_id = b.slot_id
    SET b.status = 'Completed'
    WHERE b.booking_id = ?
    AND s.lecturer_id = ?
    AND b.status = 'Approved'
");

$stmt->execute([$bookingId, $me['userId']]);

if ($stmt->rowCount() == 0) {
    send_error('Booking not found or is not Approved.', 409);
}

send_json(['ok' => true]);
