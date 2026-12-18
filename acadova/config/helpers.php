<?php
// helpers.php - small functions used by every file in the api folder.

session_start();
date_default_timezone_set('Asia/Kuala_Lumpur');
header('Content-Type: application/json');

// Sends data back to the web page as JSON, then stops the script.
function send_json($data, $status = 200)
{
    http_response_code($status);
    echo json_encode($data);
    exit;
}

// Sends an error message back to the web page.
function send_error($message, $status = 400)
{
    send_json(['error' => $message], $status);
}

// Stops the request if it uses the wrong method (GET or POST).
function require_method($method)
{
    if ($_SERVER['REQUEST_METHOD'] != $method) {
        send_error('Method not allowed.', 405);
    }
}

// Reads the data sent by the web page (JSON) into an array.
function get_input()
{
    $json = file_get_contents('php://input');
    $data = json_decode($json, true);
    if (!is_array($data)) {
        return [];
    }
    return $data;
}

// Makes sure the user is logged in. Returns the user's details.
function require_login()
{
    if (!isset($_SESSION['user'])) {
        send_error('Please log in first.', 401);
    }
    return $_SESSION['user'];
}

// Makes sure the user is logged in AND has the right role ('student' or 'lecturer').
function require_role($role)
{
    $user = require_login();
    if ($user['role'] != $role) {
        send_error('You do not have permission to do this.', 403);
    }
    return $user;
}

