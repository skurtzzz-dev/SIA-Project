USE museum_booking;

-- Run this once on an existing installation to store contact details
-- for the organizer / contact person.
ALTER TABLE bookings
    ADD COLUMN contact_number VARCHAR(11) NOT NULL DEFAULT '' AFTER organizer_name,
    ADD COLUMN contact_email VARCHAR(180) NOT NULL DEFAULT '' AFTER contact_number;
