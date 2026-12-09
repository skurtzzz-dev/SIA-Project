<?php
require_once __DIR__ . '/../includes/functions.php';
require_once __DIR__ . '/../config/database.php';

$reference = strtoupper(trim($_GET['reference'] ?? ''));
if ($reference === '' || strlen($reference) > 32) {
    json_response(['success' => false, 'message' => 'Enter a valid booking reference number.'], 422);
}
$stmt = $pdo->prepare('SELECT reference_no, category, organization_name, organizer_name, visitor_count, bus_count, visit_date, start_time, end_time, status, created_at FROM bookings WHERE reference_no = ? LIMIT 1');
$stmt->execute([$reference]);
$booking = $stmt->fetch();
if (!$booking) {
    json_response(['success' => false, 'message' => 'No booking was found with that reference number.'], 404);
}
$booking['visitor_count'] = (int)$booking['visitor_count'];
$booking['bus_count'] = (int)$booking['bus_count'];
$booking['start_time'] = date('g:i A', strtotime($booking['start_time']));
$booking['end_time'] = date('g:i A', strtotime($booking['end_time']));
$booking['visit_date_label'] = date('F j, Y', strtotime($booking['visit_date']));
$booking['booked_at_label'] = date('M j, Y g:i A', strtotime($booking['created_at']));
json_response(['success' => true, 'booking' => $booking]);
