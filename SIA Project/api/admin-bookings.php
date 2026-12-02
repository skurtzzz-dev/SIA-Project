<?php
require_once __DIR__ . '/../includes/functions.php';
require_once __DIR__ . '/../config/database.php';
require_admin();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $date = trim($_GET['date'] ?? '');
    $status = trim($_GET['status'] ?? '');
    $search = trim($_GET['q'] ?? '');
    $where = [];
    $params = [];
    if ($date !== '' && valid_visit_date($date)) {
        $where[] = 'visit_date = ?';
        $params[] = $date;
    }
    if ($status !== '' && in_array($status, ['Pending', 'Confirmed', 'Cancelled', 'Completed'], true)) {
        $where[] = 'status = ?';
        $params[] = $status;
    }
    if ($search !== '') {
        $where[] = '(reference_no LIKE ? OR organization_name LIKE ? OR organizer_name LIKE ?)';
        $term = '%' . $search . '%';
        array_push($params, $term, $term, $term);
    }
    $sql = 'SELECT id, reference_no, category, organization_name, organizer_name, visitor_count, bus_count, visit_date, start_time, end_time, status, created_at FROM bookings';
    if ($where) $sql .= ' WHERE ' . implode(' AND ', $where);
    $sql .= ' ORDER BY visit_date DESC, start_time ASC LIMIT 300';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $bookings = $stmt->fetchAll();
    foreach ($bookings as &$booking) {
        $booking['visitor_count'] = (int)$booking['visitor_count'];
        $booking['bus_count'] = (int)$booking['bus_count'];
        $booking['visit_date_label'] = date('M j, Y', strtotime($booking['visit_date']));
        $booking['booked_at_label'] = date('M j, Y g:i A', strtotime($booking['created_at']));
        $booking['time_label'] = date('g:i A', strtotime($booking['start_time'])) . ' – ' . date('g:i A', strtotime($booking['end_time']));
    }
    unset($booking);
    json_response(['success' => true, 'bookings' => $bookings]);
}

if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    if (!verify_csrf_token($_SERVER['HTTP_X_CSRF_TOKEN'] ?? null)) {
        json_response(['success' => false, 'message' => 'Security token expired. Refresh and try again.'], 419);
    }
    $input = json_decode(file_get_contents('php://input'), true);
    $id = filter_var($input['id'] ?? null, FILTER_VALIDATE_INT);
    if (!$id) {
        json_response(['success' => false, 'message' => 'Invalid booking.'], 422);
    }
    try {
        $pdo->beginTransaction();
        $get = $pdo->prepare('SELECT id, reference_no FROM bookings WHERE id = ? FOR UPDATE');
        $get->execute([$id]);
        $booking = $get->fetch();
        if (!$booking) {
            $pdo->rollBack();
            json_response(['success' => false, 'message' => 'Booking not found.'], 404);
        }
        $delete = $pdo->prepare('DELETE FROM bookings WHERE id = ?');
        $delete->execute([$id]);
        $pdo->commit();
        json_response(['success' => true, 'message' => 'Booking deleted successfully.']);
    } catch (Throwable $exception) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        error_log('Admin booking delete failed: ' . $exception->getMessage());
        json_response(['success' => false, 'message' => 'Unable to delete booking. Please try again.'], 500);
    }
}

if ($_SERVER['REQUEST_METHOD'] !== 'PATCH' && $_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_response(['success' => false, 'message' => 'Method not allowed.'], 405);
}
if (!verify_csrf_token($_SERVER['HTTP_X_CSRF_TOKEN'] ?? null)) {
    json_response(['success' => false, 'message' => 'Security token expired. Refresh and try again.'], 419);
}
$input = json_decode(file_get_contents('php://input'), true);
$id = filter_var($input['id'] ?? null, FILTER_VALIDATE_INT);
$newStatus = trim((string)($input['status'] ?? ''));
$note = trim((string)($input['note'] ?? ''));
$allowed = ['Pending', 'Confirmed', 'Cancelled', 'Completed'];
if (!$id || !in_array($newStatus, $allowed, true)) {
    json_response(['success' => false, 'message' => 'Invalid booking or status.'], 422);
}
if (mb_strlen($note) > 500) $note = mb_substr($note, 0, 500);

try {
    $pdo->beginTransaction();
    $get = $pdo->prepare('SELECT * FROM bookings WHERE id = ? FOR UPDATE');
    $get->execute([$id]);
    $booking = $get->fetch();
    if (!$booking) {
        $pdo->rollBack();
        json_response(['success' => false, 'message' => 'Booking not found.'], 404);
    }
    $oldStatus = $booking['status'];
    if (in_array($newStatus, ['Pending', 'Confirmed'], true)) {
        $lockInsert = $pdo->prepare('INSERT IGNORE INTO schedule_locks (visit_date) VALUES (?)');
        $lockInsert->execute([$booking['visit_date']]);
        $lock = $pdo->prepare('SELECT visit_date FROM schedule_locks WHERE visit_date = ? FOR UPDATE');
        $lock->execute([$booking['visit_date']]);
        $conflict = $pdo->prepare("SELECT id FROM bookings WHERE visit_date = ? AND id <> ? AND status IN ('Pending', 'Confirmed') AND start_time < ? AND end_time > ? LIMIT 1");
        $conflict->execute([$booking['visit_date'], $id, $booking['end_time'], $booking['start_time']]);
        if ($conflict->fetch()) {
            $pdo->rollBack();
            json_response(['success' => false, 'message' => 'This time slot is already occupied by another pending or confirmed booking.'], 409);
        }
    }
    $update = $pdo->prepare('UPDATE bookings SET status = ?, admin_notes = ? WHERE id = ?');
    $update->execute([$newStatus, $note !== '' ? $note : $booking['admin_notes'], $id]);
    if ($oldStatus !== $newStatus || $note !== '') {
        $history = $pdo->prepare('INSERT INTO booking_status_history (booking_id, old_status, new_status, changed_by, note) VALUES (?, ?, ?, ?, ?)');
        $history->execute([$id, $oldStatus, $newStatus, (int)$_SESSION['admin_id'], $note !== '' ? $note : null]);
    }
    $pdo->commit();
    json_response(['success' => true, 'message' => 'Booking updated successfully.']);
} catch (Throwable $exception) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    error_log('Admin booking update failed: ' . $exception->getMessage());
    json_response(['success' => false, 'message' => 'Unable to update booking. Please try again.'], 500);
}
