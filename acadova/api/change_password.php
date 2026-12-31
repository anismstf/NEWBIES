<?php
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../config/helpers.php';

require_method('POST');
$user = require_login();

$input = get_input();
$currentPassword = $input['currentPassword'] ?? '';
$newPassword = $input['newPassword'] ?? '';

if (!is_string($currentPassword) || !is_string($newPassword) ||
    $currentPassword === '' || $newPassword === '') {
    send_error('Please enter your current password and a new password.');
}

if (strlen($newPassword) < 8) {
    send_error('New password must be at least 8 characters long.');
}

$stmt = $pdo->prepare('SELECT password_hash FROM users WHERE user_id = ?');
$stmt->execute([$user['userId']]);
$storedPassword = $stmt->fetchColumn();

if (!$storedPassword || !password_verify($currentPassword, $storedPassword)) {
    send_error('Current password is incorrect.');
}

$newPasswordHash = password_hash($newPassword, PASSWORD_DEFAULT);
$stmt = $pdo->prepare('UPDATE users SET password_hash = ? WHERE user_id = ?');
$stmt->execute([$newPasswordHash, $user['userId']]);

send_json(['ok' => true]);
