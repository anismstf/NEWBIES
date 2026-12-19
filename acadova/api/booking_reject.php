<?php
// FR-09: a lecturer rejects a Pending request (Pending -> Rejected). The slot becomes Available again.
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../config/helpers.php';

require_method('POST');
$me = require_role('lecturer');

$input = get_input();
$bookingId = (int)($input['id'] ?? 0);

// Find the booking (it must be on one of this lecturer's slots)
$stmt = $pdo->prepare('SELECT b.booking_id, b.slot_id, b.status
                       FROM bookings b
                       JOIN consultation_slots s ON s.slot_id = b.slot_id
                       WHERE b.booking_id = ? AND s.lecturer_id = ?');
$stmt->execute([$bookingId, $me['userId']]);
$booking = $stmt->fetch();

if (!$booking) {
    send_error('Booking not found.', 404);
}
if ($booking['status'] != 'Pending') {
    send_error('Only Pending requests can be rejected.', 409);
}

// Change the status to Rejected
$stmt = $pdo->prepare("UPDATE bookings SET status = 'Rejected' WHERE booking_id = ?");
$stmt->execute([$bookingId]);

// Make the slot Available again
$stmt = $pdo->prepare("UPDATE consultation_slots SET slot_status = 'Available' WHERE slot_id = ?");
$stmt->execute([$booking['slot_id']]);

send_json(['ok' => true]);

