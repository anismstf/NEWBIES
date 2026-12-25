<?php
// FR-08: Lecturer views published-slot bookings and preferred-time requests.
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../config/helpers.php';

require_method('GET');
$me = require_role('lecturer');

// Requests from published consultation slots
$sqlBookings = "
    SELECT
        b.booking_id,
        'booking' AS request_type,
        u.full_name AS student,
        st.matric_no,
        s.slot_date,
        TIME_FORMAT(s.start_time, '%H:%i') AS start_time,
        TIME_FORMAT(s.end_time, '%H:%i') AS end_time,
        s.location,
        b.consultation_type,
        b.purpose,
        b.status,
        b.meeting_link
    FROM bookings b
    JOIN consultation_slots s ON s.slot_id = b.slot_id
    JOIN users u ON u.user_id = b.student_id
    JOIN students st ON st.user_id = b.student_id
    WHERE s.lecturer_id = ?
";

// Requests for a student's preferred date and time
$sqlSlotRequests = "
    SELECT
        sr.request_id AS booking_id,
        'slot_request' AS request_type,
        u.full_name AS student,
        st.matric_no,
        sr.preferred_date AS slot_date,
        TIME_FORMAT(sr.start_time, '%H:%i') AS start_time,
        TIME_FORMAT(sr.end_time, '%H:%i') AS end_time,
        NULL AS location,
        sr.consultation_type,
        sr.purpose,
        sr.status,
        NULL AS meeting_link
    FROM slot_requests sr
    JOIN users u ON u.user_id = sr.student_id
    JOIN students st ON st.user_id = sr.student_id
    WHERE sr.lecturer_id = ?
";

$stmt = $pdo->prepare("
    ($sqlBookings)
    UNION ALL
    ($sqlSlotRequests)
    ORDER BY (status = 'Pending') DESC, slot_date ASC, start_time ASC
");

$stmt->execute([$me['userId'], $me['userId']]);

send_json($stmt->fetchAll()); 