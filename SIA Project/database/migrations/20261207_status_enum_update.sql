USE museum_booking;

-- Widen the enum first so both the legacy and the new values can coexist
-- while the existing rows are remapped.
ALTER TABLE bookings
    MODIFY status ENUM('Pending','Confirmed','Cancelled','Completed','Done','Rescheduled')
    NOT NULL DEFAULT 'Pending';

-- Map the legacy lifecycle onto the new one.
UPDATE bookings SET status = 'Done' WHERE status = 'Completed';
UPDATE bookings SET status = 'Rescheduled' WHERE status = 'Confirmed';

-- Narrow to the final set. New visitor bookings still start as the hidden
-- 'Pending' state until a staff member marks them Done, Cancelled, or Rescheduled.
ALTER TABLE bookings
    MODIFY status ENUM('Pending','Done','Cancelled','Rescheduled')
    NOT NULL DEFAULT 'Pending';
