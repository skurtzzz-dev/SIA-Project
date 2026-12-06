<?php
require_once __DIR__ . '/../includes/functions.php';
if (!empty($_SESSION['admin_id'])) {
    header('Location: index.php');
    exit;
}
$error = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!verify_csrf_token($_POST['csrf_token'] ?? null)) {
        $error = 'Your session expired. Refresh the page and try again.';
    } else {
        $username = trim($_POST['username'] ?? '');
        $password = $_POST['password'] ?? '';
        require_once __DIR__ . '/../config/database.php';
        $stmt = $pdo->prepare('SELECT id, username, password_hash FROM admins WHERE username = ? LIMIT 1');
        $stmt->execute([$username]);
        $admin = $stmt->fetch();
        if ($admin && password_verify($password, $admin['password_hash'])) {
            session_regenerate_id(true);
            $_SESSION['admin_id'] = (int)$admin['id'];
            $_SESSION['admin_username'] = $admin['username'];
            $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
            $update = $pdo->prepare('UPDATE admins SET last_login_at = NOW() WHERE id = ?');
            $update->execute([(int)$admin['id']]);
            header('Location: index.php');
            exit;
        }
        $error = 'Incorrect username or password.';
    }
}
?>
<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Staff Sign In | Intramuros Light and Sound Museum</title><link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Playfair+Display:wght@600;700&display=swap" rel="stylesheet"><link rel="stylesheet" href="../assets/css/style.css"></head>
<body class="login-page"><a class="back-home" href="../index.php">← Back to visitor booking</a><main class="login-shell"><div class="login-visual"><span class="brand-mark">M</span><span class="eyebrow">MUSEUM OPERATIONS</span><h1>Every visit,<br><em>in good order.</em></h1><p>Manage group reservations, coordinate daily schedules, and keep track of visitor activity.</p><div class="login-visual-bottom">STAFF PORTAL · SECURE ACCESS</div></div><div class="login-form-wrap"><div class="login-form-inner"><span class="eyebrow">WELCOME BACK</span><h2>Staff sign in</h2><p>Enter your administrator credentials to continue.</p><?php if ($error): ?><div class="alert alert-error"><?= e($error) ?></div><?php endif; ?><form method="post"><input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>"><label class="field"><span>Username</span><input type="text" name="username" required autocomplete="username" placeholder="Your username"></label><label class="field"><span>Password</span><input type="password" name="password" required autocomplete="current-password" placeholder="Your password"></label><button type="submit" class="button button-primary button-submit">Sign in <span>→</span></button></form><small class="login-help">Need access? Contact the museum system administrator.</small></div></div></main><script src="../assets/js/sound.js"></script></body></html>
