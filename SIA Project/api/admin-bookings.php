<?php
require_once __DIR__ . '/../includes/functions.php';
require_once __DIR__ . '/../config/database.php';
require_admin();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $date = trim($_GET['date'] ?? '');
    $status = trim($_GET['status'] ?? '');
    $search = trim($_GET['q'] ?? '');
    $sort = trim($_GET['sort'] ?? '');
    $orderBy = 'b.visit_date DESC, b.start_time ASC';
    if ($sort === 'pax_desc') {
        $orderBy = 'b.visitor_count DESC, b.visit_date DESC, b.start_time ASC';
    } elseif ($sort === 'pax_asc') {
        $orderBy = 'b.visitor_count ASC, b.visit_date DESC, b.start_time ASC';
    } elseif ($sort === 'visit_date_asc') {
        $orderBy = 'b.visit_date ASC, b.start_time ASC';
    } elseif ($sort === 'visit_date_desc') {
        $orderBy = 'b.visit_date DESC, b.start_time ASC';
    }
    $where = [];
    $params = [];
    if ($date !== '' && valid_visit_date($date)) {
        $where[] = 'b.visit_date = ?';
        $params[] = $date;
    }
    if ($status !== '' && in_array($status, ['Pending', 'Done', 'Cancelled', 'Rescheduled'], true)) {
        $where[] = 'b.status = ?';
        $params[] = $status;
    }
    if ($search !== '') {
        $where[] = '(b.reference_no LIKE ? OR b.organization_name LIKE ? OR b.organizer_name LIKE ? OR b.contact_number LIKE ? OR b.contact_email LIKE ?)';
        $term = '%' . $search . '%';
        array_push($params, $term, $term, $term, $term, $term);
    }
    $sql = 'SELECT b.id, b.reference_no, b.category, b.organization_name, b.organizer_name, b.contact_number, b.contact_email, b.visitor_count, b.bus_count, b.visit_date, b.start_time, b.end_time, b.status, b.created_at
        FROM bookings b';
    if ($where) $sql .= ' WHERE ' . implode(' AND ', $where);
    $sql .= ' ORDER BY ' . $orderBy . ' LIMIT 300';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $bookings = $stmt->fetchAll();
    foreach ($bookings as &$booking) {
        $booking['visitor_count'] = (int)$booking['visitor_count'];
        $booking['bus_count'] = (int)$booking['bus_count'];
        $booking['visit_date_label'] = date('M j, Y', strtotime($booking['visit_date']));
        $booking['booked_date_label'] = date('M j, Y', strtotime($booking['created_at']));
        $booking['booked_time_label'] = date('g:i A', strtotime($booking['created_at']));
        $booking['time_label'] = date('g:i A', strtotime($booking['start_time'])) . ' – ' . date('g:i A', strtotime($booking['end_time']));
    }
    unset($booking);
    json_response(['success' => true, 'bookings' => $bookings]);
}

if (!in_array($_SERVER['REQUEST_METHOD'], ['PATCH', 'POST', 'DELETE'], true)) {
    json_response(['success' => false, 'message' => 'Method not allowed.'], 405);
}
if (!verify_csrf_token($_SERVER['HTTP_X_CSRF_TOKEN'] ?? null)) {
    json_response(['success' => false, 'message' => 'Security token expired. Refresh and try again.'], 419);
}
$input = json_decode(file_get_contents('php://input'), true);
$input = is_array($input) ? $input : [];
$id = filter_var($input['id'] ?? null, FILTER_VALIDATE_INT);

if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    if (!$id) {
        json_response(['success' => false, 'message' => 'Invalid booking.'], 422);
    }
    try {
        $delete = $pdo->prepare('DELETE FROM bookings WHERE id = ?');
        $delete->execute([$id]);
        if ($delete->rowCount() === 0) {
            json_response(['success' => false, 'message' => 'Booking not found.'], 404);
        }
        json_response(['success' => true, 'message' => 'Booking deleted successfully.']);
    } catch (Throwable $exception) {
        error_log('Admin booking delete failed: ' . $exception->getMessage());
        json_response(['success' => false, 'message' => 'Unable to delete booking. Please try again.'], 500);
    }
}

$newStatus = trim((string)($input['status'] ?? ''));
$note = trim((string)($input['note'] ?? ''));
$allowed = ['Pending', 'Done', 'Cancelled', 'Rescheduled'];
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
    // Every status except Cancelled keeps the slot reserved, including Done/Confirmed.
    if ($newStatus !== 'Cancelled') {
        $lockInsert = $pdo->prepare('INSERT IGNORE INTO schedule_locks (visit_date) VALUES (?)');
        $lockInsert->execute([$booking['visit_date']]);
        $lock = $pdo->prepare('SELECT visit_date FROM schedule_locks WHERE visit_date = ? FOR UPDATE');
        $lock->execute([$booking['visit_date']]);
        $conflict = $pdo->prepare("SELECT id FROM bookings WHERE visit_date = ? AND id <> ? AND status <> 'Cancelled' AND start_time < ? AND end_time > ? LIMIT 1");
        $conflict->execute([$booking['visit_date'], $id, $booking['end_time'], $booking['start_time']]);
        if ($conflict->fetch()) {
            $pdo->rollBack();
            json_response(['success' => false, 'message' => 'This time slot is already occupied by another active booking.'], 409);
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
