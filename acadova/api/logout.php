<?php
// FR-18: log out
require_once __DIR__ . '/../config/helpers.php';

require_method('POST');

session_destroy();
send_json(['ok' => true]);
