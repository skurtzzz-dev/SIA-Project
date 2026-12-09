<?php
require_once __DIR__ . '/../includes/functions.php';
require_once __DIR__ . '/../config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_response(['success' => false, 'message' => 'Method not allowed.'], 405);
}
if (!verify_csrf_token($_SERVER['HTTP_X_CSRF_TOKEN'] ?? null)) {
    json_response(['success' => false, 'message' => 'Security token expired. Refresh the page and try again.'], 419);
}

$input = json_decode(file_get_contents('php://input'), true);
if (!is_array($input)) {
    json_response(['success' => false, 'message' => 'Invalid request data.'], 400);
}

$category = trim((string)($input['category'] ?? ''));
$organization = trim((string)($input['organization_name'] ?? ''));
$organizer = trim((string)($input['organizer_name'] ?? ''));
$contactNumber = trim((string)($input['contact_number'] ?? ''));
$contactEmail = trim((string)($input['contact_email'] ?? ''));
$visitorCount = filter_var($input['visitor_count'] ?? null, FILTER_VALIDATE_INT);
$busCount = filter_var($input['bus_count'] ?? 0, FILTER_VALIDATE_INT);
$date = trim((string)($input['visit_date'] ?? ''));
$start = trim((string)($input['start_time'] ?? ''));

$errors = [];
if (!in_array($category, ['Local', 'Foreign'], true)) $errors['category'] = 'Choose Local or Foreign as the visitor category.';
if ($organization === '' || mb_strlen($organization) > 180) $errors['organization_name'] = 'Enter a school or organization name (maximum 180 characters).';
if ($organizer === '' || mb_strlen($organizer) > 140) $errors['organizer_name'] = 'Enter the organizer name (maximum 140 characters).';
if (!preg_match('/^\d{1,11}$/', $contactNumber)) $errors['contact_number'] = 'Enter a contact number using 1 to 11 digits only.';
if ($contactEmail === '' || mb_strlen($contactEmail) > 180 || !filter_var($contactEmail, FILTER_VALIDATE_EMAIL)) $errors['contact_email'] = 'Enter a valid contact email address.';
if ($visitorCount === false || $visitorCount < 1 || $visitorCount > 5000) $errors['visitor_count'] = 'Visitor count must be between 1 and 5,000.';
if ($busCount === false || $busCount < 0 || $busCount > 100) $errors['bus_count'] = 'Bus count must be between 0 and 100.';
if (!valid_visit_date($date) || !is_open_day($date) || $date < date('Y-m-d')) $errors['visit_date'] = 'Choose a future date from Thursday to Sunday.';

$slot = null;
foreach (get_daily_slots() as $candidate) {
    if ($candidate['start_time'] === $start) {
        $slot = $candidate;
        break;
    }
}
if ($slot === null) $errors['start_time'] = 'Choose one of the available 35-minute time slots.';
if ($date === date('Y-m-d') && $slot !== null && $slot['start_time'] <= date('H:i:s')) $errors['start_time'] = 'That time has already passed. Please choose a later slot.';

if ($errors) {
    json_response([
        'success' => false,
        'message' => implode(' ', array_values($errors)),
        'errors' => $errors,
    ], 422);
}

try {
    $pdo->beginTransaction();
    // Lock the selected calendar day so simultaneous requests cannot take the same slot.
    $lockInsert = $pdo->prepare('INSERT IGNORE INTO schedule_locks (visit_date) VALUES (?)');
    $lockInsert->execute([$date]);
    $lock = $pdo->prepare('SELECT visit_date FROM schedule_locks WHERE visit_date = ? FOR UPDATE');
    $lock->execute([$date]);

    $conflict = $pdo->prepare("SELECT id FROM bookings WHERE visit_date = ? AND status IN ('Pending', 'Rescheduled') AND start_time < ? AND end_time > ? LIMIT 1");
    $conflict->execute([$date, $slot['end_time'], $slot['start_time']]);
    if ($conflict->fetch()) {
        $pdo->rollBack();
        json_response([
            'success' => false,
            'message' => 'Sorry, that time slot was just reserved. Please select another available time.',
            'errors' => ['start_time' => 'That time slot was just reserved. Please choose another available time.'],
        ], 409);
    }

    $reference = booking_reference();
    $insert = $pdo->prepare('INSERT INTO bookings (reference_no, category, organization_name, organizer_name, contact_number, contact_email, visitor_count, bus_count, visit_date, start_time, end_time, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, \'Pending\')');
    $insert->execute([$reference, $category, $organization, $organizer, $contactNumber, $contactEmail, $visitorCount, $busCount, $date, $slot['start_time'], $slot['end_time']]);
    $bookingId = (int)$pdo->lastInsertId();
    $history = $pdo->prepare('INSERT INTO booking_status_history (booking_id, old_status, new_status, note) VALUES (?, NULL, \'Pending\', \'Booking request submitted by visitor.\')');
    $history->execute([$bookingId]);
    $pdo->commit();

    json_response(['success' => true, 'message' => 'Booking request submitted successfully.', 'booking' => [
        'reference_no' => $reference,
        'organization_name' => $organization,
        'visit_date' => $date,
        'start_time' => substr($slot['start_time'], 0, 5),
        'end_time' => substr($slot['end_time'], 0, 5),
        'status' => 'Pending',
    ]], 201);
} catch (Throwable $exception) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    error_log('Booking submission failed: ' . $exception->getMessage());
    json_response(['success' => false, 'message' => 'The booking could not be saved. Please try again.'], 500);
}
