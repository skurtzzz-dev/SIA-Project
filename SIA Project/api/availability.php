<?php
require_once __DIR__ . '/../includes/functions.php';
require_once __DIR__ . '/../config/database.php';

$date = trim($_GET['date'] ?? '');
if (!valid_visit_date($date)) {
    json_response(['success' => false, 'message' => 'Please provide a valid visit date.'], 422);
}
if (!is_open_day($date)) {
    json_response(['success' => true, 'date' => $date, 'is_open' => false, 'slots' => [], 'message' => 'The museum is open Thursday to Sunday only.']);
}
if ($date < date('Y-m-d')) {
    json_response(['success' => true, 'date' => $date, 'is_open' => true, 'slots' => [], 'message' => 'Past dates cannot be booked.']);
}

$stmt = $pdo->prepare("SELECT start_time, end_time FROM bookings WHERE visit_date = ? AND status IN ('Pending', 'Rescheduled')");
$stmt->execute([$date]);
$occupied = [];
foreach ($stmt->fetchAll() as $row) {
    $occupied[$row['start_time']] = true;
}

$slots = [];
foreach (get_daily_slots() as $slot) {
    $isPastTime = $date === date('Y-m-d') && $slot['start_time'] <= date('H:i:s');
    $available = !isset($occupied[$slot['start_time']]) && !$isPastTime;
    $slots[] = $slot + ['available' => $available, 'status' => $available ? 'Available' : (isset($occupied[$slot['start_time']]) ? 'Booked' : 'Unavailable')];
}
json_response(['success' => true, 'date' => $date, 'is_open' => true, 'slots' => $slots]);
