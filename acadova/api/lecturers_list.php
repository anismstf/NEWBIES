
<?php
// Get all lecturers for the student request form
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../config/helpers.php';

require_method('GET');
require_role('student');

$sql = "SELECT u.user_id, u.full_name, l.staff_id
        FROM lecturers l
        JOIN users u ON u.user_id = l.user_id
        ORDER BY u.full_name";

$stmt = $pdo->query($sql);

send_json($stmt->fetchAll());

