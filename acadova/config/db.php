<?php
// db.php - connects PHP to the MySQL database.
// Change $password if your MySQL root user has a password.
$host = 'localhost';
$dbname = 'acadova';
$username = 'root';
$password = '';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Cannot connect to the database. Is MySQL running?']);
    exit;
}
