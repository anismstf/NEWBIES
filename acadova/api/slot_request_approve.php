<?php
// Lecturer approves a student's preferred-time request.
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../config/helpers.php';

require_method('POST');
$me = require_role('lecturer');

$input = get_input();

$requestId = (int)($input['id'] ?? 0);
$meetingLink = trim($input['meetingLink'] ?? '');

if ($requestId <= 0) {
    send_error('Invalid request ID.', 400);
}

try {
    $pdo->beginTransaction();

    // Find and lock the request belonging to this lecturer.
    $stmt = $pdo->prepare("
        SELECT *
        FROM slot_requests
        WHERE request_id = ?
        AND lecturer_id = ?
        FOR UPDATE
    ");
    $stmt->execute([$requestId, $me['userId']]);
    $request = $stmt->fetch();

    if (!$request) {
        $pdo->rollBack();
        send_error('Request not found.', 404);
    }

    if ($request['status'] != 'Pending') {
        $pdo->rollBack();
        send_error('Only Pending requests can be approved.', 409);
    }

    // Online consultations require a meeting link.
    if ($request['consultation_type'] == 'Online' && $meetingLink == '') {
        $pdo->rollBack();
        send_error('Please enter a meeting link for online consultation.', 400);
    }

    // Prevent overlapping consultation slots.
    $stmt = $pdo->prepare("
        SELECT slot_id
        FROM consultation_slots
        WHERE lecturer_id = ?
        AND slot_date = ?
        AND start_time < ?
        AND end_time > ?
        FOR UPDATE
    ");

    $stmt->execute([
        $me['userId'],
        $request['preferred_date'],
        $request['end_time'],
        $request['start_time']
    ]);

    if ($stmt->fetch()) {
        $pdo->rollBack();
        send_error('This time conflicts with an existing consultation slot.', 409);
    }

    // Create a booked consultation slot after approval.
    // Location is NULL because the student request does not specify a room.
    $stmt = $pdo->prepare("
        INSERT INTO consultation_slots
        (lecturer_id, slot_date, start_time, end_time, location, slot_status)
        VALUES (?, ?, ?, ?, NULL, 'Booked')
    ");

    $stmt->execute([
        $me['userId'],
        $request['preferred_date'],
        $request['start_time'],
        $request['end_time']
    ]);

    $slotId = $pdo->lastInsertId();

    // Create the confirmed booking.
    $stmt = $pdo->prepare("
        INSERT INTO bookings
        (slot_id, student_id, purpose, status, consultation_type, meeting_link)
        VALUES (?, ?, ?, 'Approved', ?, ?)
    ");

    $stmt->execute([
        $slotId,
        $request['student_id'],
        $request['purpose'],
        $request['consultation_type'],
        $meetingLink ?: null
    ]);

    // Update the original preferred-time request.
    $stmt = $pdo->prepare("
        UPDATE slot_requests
        SET status = 'Approved', slot_id = ?
        WHERE request_id = ?
    ");

    $stmt->execute([$slotId, $requestId]);

    $pdo->commit();

    send_json(['ok' => true]);

} catch (Throwable $error) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    send_error('Unable to approve the request. Please try again.', 500);
}