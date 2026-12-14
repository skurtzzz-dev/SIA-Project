<?php
require_once __DIR__ . '/../includes/functions.php';
require_once __DIR__ . '/../config/database.php';
require_admin();

$today = date('Y-m-d');
$weekStart = get_week_start($today);
$weekEnd = get_week_end($today);
$monthStart = date('Y-m-01');
$monthEnd = date('Y-m-t');

$counts = ['Pending' => 0, 'Done' => 0, 'Cancelled' => 0, 'Rescheduled' => 0];
foreach ($pdo->query('SELECT status, COUNT(*) AS total FROM bookings GROUP BY status')->fetchAll() as $row) {
    $counts[$row['status']] = (int)$row['total'];
}

$visitorStmt = $pdo->prepare("SELECT
    COALESCE(SUM(CASE WHEN visit_date = ? AND status <> 'Cancelled' THEN visitor_count ELSE 0 END), 0) AS daily,
    COALESCE(SUM(CASE WHEN visit_date BETWEEN ? AND ? AND status <> 'Cancelled' THEN visitor_count ELSE 0 END), 0) AS weekly,
    COALESCE(SUM(CASE WHEN visit_date BETWEEN ? AND ? AND status <> 'Cancelled' THEN visitor_count ELSE 0 END), 0) AS monthly
    FROM bookings");
$visitorStmt->execute([$today, $weekStart, $weekEnd, $monthStart, $monthEnd]);
$visitors = $visitorStmt->fetch();

$dayStmt = $pdo->prepare("SELECT visit_date, COUNT(*) AS bookings, COALESCE(SUM(CASE WHEN status <> 'Cancelled' THEN visitor_count ELSE 0 END), 0) AS visitors FROM bookings WHERE visit_date BETWEEN ? AND ? GROUP BY visit_date ORDER BY visit_date");
$dayStmt->execute([$weekStart, $weekEnd]);
$weekly = [];
$byDate = [];
foreach ($dayStmt->fetchAll() as $row) $byDate[$row['visit_date']] = $row;
for ($i = 0; $i < 7; $i++) {
    $date = (new DateTimeImmutable($weekStart))->modify('+' . $i . ' days')->format('Y-m-d');
    $weekly[] = [
        'date' => $date,
        'label' => date('D', strtotime($date)),
        'visitors' => isset($byDate[$date]) ? (int)$byDate[$date]['visitors'] : 0,
    ];
}

$todayStmt = $pdo->prepare("SELECT id, reference_no, category, organization_name, organizer_name, contact_number, contact_email, visitor_count, bus_count, start_time, end_time, status FROM bookings WHERE visit_date = ? AND status <> 'Cancelled' ORDER BY start_time ASC");
$todayStmt->execute([$today]);
$todayBookings = $todayStmt->fetchAll();
foreach ($todayBookings as &$booking) {
    $booking['visitor_count'] = (int)$booking['visitor_count'];
    $booking['bus_count'] = (int)$booking['bus_count'];
    $booking['time_label'] = date('g:i A', strtotime($booking['start_time'])) . ' – ' . date('g:i A', strtotime($booking['end_time']));
}
unset($booking);

// Visitors and buses actually brought in, grouped by school/organization.
$orgStmt = $pdo->query("SELECT organization_name, COUNT(*) AS visits,
        COALESCE(SUM(visitor_count), 0) AS visitors,
        COALESCE(SUM(bus_count), 0) AS buses
    FROM bookings
    WHERE status = 'Done'
    GROUP BY organization_name
    ORDER BY visitors DESC, buses DESC, organization_name ASC");
$organizations = [];
foreach ($orgStmt->fetchAll() as $row) {
    $organizations[] = [
        'name' => $row['organization_name'],
        'visits' => (int)$row['visits'],
        'visitors' => (int)$row['visitors'],
        'buses' => (int)$row['buses'],
    ];
}
$organizationTotal = count($organizations);

// Top tour operators, using the organizer / contact person who brings the group.
$operatorStmt = $pdo->query("SELECT organizer_name, COUNT(*) AS visits,
        COALESCE(SUM(visitor_count), 0) AS visitors,
        COALESCE(SUM(bus_count), 0) AS buses
    FROM bookings
    WHERE status = 'Done'
    GROUP BY organizer_name
    ORDER BY visitors DESC, buses DESC, organizer_name ASC
    LIMIT 10");
$tourOperators = [];
foreach ($operatorStmt->fetchAll() as $row) {
    $tourOperators[] = [
        'name' => $row['organizer_name'],
        'visits' => (int)$row['visits'],
        'visitors' => (int)$row['visitors'],
        'buses' => (int)$row['buses'],
    ];
}

json_response([
    'success' => true,
    'date_label' => date('l, F j, Y'),
    'visitors' => ['daily' => (int)$visitors['daily'], 'weekly' => (int)$visitors['weekly'], 'monthly' => (int)$visitors['monthly']],
    'statuses' => $counts,
    'weekly' => $weekly,
    'today_schedule' => $todayBookings,
    'organizations' => $organizations,
    'organization_total' => $organizationTotal,
    'tour_operators' => $tourOperators,
]);
