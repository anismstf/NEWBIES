<?php
// Returns the logged-in user (the portals use it to show the name and check the role)
require_once __DIR__ . '/../config/helpers.php';

require_method('GET');

send_json(require_login());