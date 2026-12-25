<?php
// Lecturer rejects a student's preferred-time request.
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../config/helpers.php';

require_method('POST');
$me = require_role('lecturer');

$input = get_input();
$requestId = (int)($input['id'] ?? 0);

if ($requestId <= 0) {
    send_error('Invalid request ID.', 400);
}

$stmt = $pdo->prepare("
    UPDATE slot_requests
    SET status = 'Rejected'
    WHERE request_id = ?
    AND lecturer_id = ?
    AND status = 'Pending'
");

$stmt->execute([$requestId, $me['userId']]);

if ($stmt->rowCount() == 0) {
    send_error('Request not found or it has already been processed.', 404);
}

send_json(['ok' => true]);