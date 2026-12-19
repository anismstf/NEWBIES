<?php
// FR-06: a student cancels a Pending or Approved booking. The slot becomes Available again.
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../config/helpers.php';

require_method('POST');
$me = require_role('student');

$input = get_input();
$bookingId = (int)($input['id'] ?? 0);

// Find the booking (it must belong to this student)
$stmt = $pdo->prepare('SELECT booking_id, slot_id, status FROM bookings WHERE booking_id = ? AND student_id = ?');
$stmt->execute([$bookingId, $me['userId']]);
$booking = $stmt->fetch();

if (!$booking) {
    send_error('Booking not found.', 404);
}
if ($booking['status'] != 'Pending' && $booking['status'] != 'Approved') {
    send_error('Only Pending or Approved bookings can be cancelled.', 409);
}

// Change the booking status to Cancelled
$stmt = $pdo->prepare("UPDATE bookings SET status = 'Cancelled' WHERE booking_id = ?");
$stmt->execute([$bookingId]);

// Make the slot Available again
$stmt = $pdo->prepare("UPDATE consultation_slots SET slot_status = 'Available' WHERE slot_id = ?");
$stmt->execute([$booking['slot_id']]);

send_json(['ok' => true]);

