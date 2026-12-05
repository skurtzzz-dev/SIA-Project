<?php
require_once __DIR__ . '/bootstrap.php';

function valid_visit_date(string $date): bool
{
    $parsed = DateTime::createFromFormat('!Y-m-d', $date);
    return $parsed !== false && $parsed->format('Y-m-d') === $date;
}

function is_open_day(string $date): bool
{
    if (!valid_visit_date($date)) {
        return false;
    }
    // ISO-8601: Thursday=4 through Sunday=7.
    $day = (int) (new DateTimeImmutable($date))->format('N');
    return $day >= 4 && $day <= 7;
}

function get_daily_slots(): array
{
    $slots = [];
    $start = new DateTimeImmutable('08:00:00');
    $closing = new DateTimeImmutable('19:00:00');
    while (true) {
        $end = $start->modify('+35 minutes');
        if ($end > $closing) {
            break;
        }
        $slots[] = [
            'start_time' => $start->format('H:i:s'),
            'end_time' => $end->format('H:i:s'),
            'label' => $start->format('g:i A') . ' – ' . $end->format('g:i A'),
        ];
        $start = $end;
    }
    return $slots;
}

function booking_reference(): string
{
    return 'MUS-' . date('ymd') . '-' . strtoupper(bin2hex(random_bytes(3)));
}

function get_week_start(string $date): string
{
    $d = new DateTimeImmutable($date);
    return $d->modify('monday this week')->format('Y-m-d');
}

function get_week_end(string $date): string
{
    $d = new DateTimeImmutable(get_week_start($date));
    return $d->modify('+6 days')->format('Y-m-d');
}
