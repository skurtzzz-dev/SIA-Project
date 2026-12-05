<?php
// Run from the project folder using CLI only:
// php scripts/create_admin.php admin "Choose-A-Strong-Password"
if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit("Run this script from the command line.\n");
}

if ($argc < 3) {
    fwrite(STDERR, "Usage: php scripts/create_admin.php <username> <password>\n");
    exit(1);
}

$username = trim($argv[1]);
$password = $argv[2];
if (!preg_match('/^[A-Za-z0-9_.-]{3,80}$/', $username)) {
    fwrite(STDERR, "Username must be 3-80 characters and contain only letters, numbers, dot, underscore, or hyphen.\n");
    exit(1);
}
if (strlen($password) < 10) {
    fwrite(STDERR, "Use a password with at least 10 characters.\n");
    exit(1);
}

require_once __DIR__ . '/../config/database.php';

$check = $pdo->prepare('SELECT id FROM admins WHERE username = ? LIMIT 1');
$check->execute([$username]);
if ($check->fetch()) {
    fwrite(STDERR, "That username already exists.\n");
    exit(1);
}

$hash = password_hash($password, PASSWORD_DEFAULT);
$insert = $pdo->prepare('INSERT INTO admins (username, password_hash) VALUES (?, ?)');
$insert->execute([$username, $hash]);
echo "Administrator account created successfully.\n";
