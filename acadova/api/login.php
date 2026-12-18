<?php
// FR-01, FR-02: login for students and lecturers
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../config/helpers.php';

require_method('POST');

$input = get_input();
$role = $input['role'] ?? '';
$loginId = trim($input['loginId'] ?? '');
$password = $input['password'] ?? '';

if ($role == '' || $loginId == '' || $password == '') {
    send_error('Please select a role and enter your ID and password.');
}

// 1. Find the user by matric number / staff ID
$stmt = $pdo->prepare('SELECT user_id, login_id, full_name, password_hash FROM users WHERE login_id = ?');
$stmt->execute([$loginId]);
$user = $stmt->fetch();

// 2. Check the password
if (!$user || !password_verify($password, $user['password_hash'])) {
    send_error('Invalid ID or password. Please try again.', 401);
}

// 3. Check that the user really is a student / lecturer
if ($role == 'student') {
    $stmt = $pdo->prepare('SELECT user_id FROM students WHERE user_id = ?');
} else {
    $stmt = $pdo->prepare('SELECT user_id FROM lecturers WHERE user_id = ?');
}
$stmt->execute([$user['user_id']]);
if (!$stmt->fetch()) {
    send_error('Invalid ID or password. Please try again.', 401);
}

// 4. Save the user in the session (this keeps them logged in)
$_SESSION['user'] = [
    'userId' => (int)$user['user_id'],
    'loginId' => $user['login_id'],
    'fullName' => $user['full_name'],
    'role' => $role
];
send_json($_SESSION['user']);

