# Museum Booking and Scheduling System

A PHP 8+ and MySQL web application with two interfaces:

- **Visitor dashboard:** view available slots, submit a group booking, receive a reference number, and check booking status.
- **Admin dashboard:** view visitor totals, weekly activity, today's schedule, manage bookings, and update reservation status.

## Built-in scheduling rules

- Operating days: Thursday, Friday, Saturday, and Sunday.
- Operating hours: 8:00 AM to 7:00 PM.
- Visit duration: 35 minutes per group.
- Slots are generated back-to-back, starting at 8:00 AM.
- The final complete slot is 5:55 PM–6:30 PM. The remaining 30 minutes are unused because another 35-minute visit would extend past closing.
- Pending, Rescheduled, and Done (Confirmed) bookings reserve their time slots in the visitor dashboard. Only Cancelled bookings release a slot.
- There is no configured visitor-per-group limit. The booking form accepts 1–5,000 visitors and 0–100 buses as input validation bounds; change these in `api/bookings.php` if needed.
- The museum can only be booked for future dates. Same-day slots that have already started are unavailable.

## Requirements

- PHP 8.1 or newer
- MySQL 8.0+ or MariaDB 10.5+
- PHP extensions: `pdo_mysql`, `mbstring`
- Apache (XAMPP is suitable) or PHP's built-in development server

## Installation using XAMPP

1. Extract the `museum-booking-system` folder into your XAMPP `htdocs` directory.
2. Start **Apache** and **MySQL** in the XAMPP Control Panel.
3. Open phpMyAdmin at `http://localhost/phpmyadmin`.
4. Import `database/schema.sql`. This creates the `museum_booking` database and its tables.
5. Open `config/config.php` and update the MySQL host, database, username, and password if your setup differs from the XAMPP defaults. The default configuration uses `root` with an empty password.
6. Open a terminal or Command Prompt in the project folder and create an administrator account:

   ```bash
   php scripts/create_admin.php admin "Choose-A-Strong-Password"
   ```

   Use your own password with at least 10 characters. Do not use the example password in a public deployment.

7. Visit `http://localhost/museum-booking-system/` for the visitor dashboard.
8. Visit `http://localhost/museum-booking-system/admin/login.php` for the staff dashboard.

## Run with PHP's built-in server

After importing the database and configuring `config/config.php`, open a terminal in the project folder:

```bash
php -S localhost:8000
```

Then open:

- Visitor page: `http://localhost:8000/`
- Admin login: `http://localhost:8000/admin/login.php`

The built-in server is for local development only, not production hosting.

## Main folders and files

```text
museum-booking-system/
├── admin/
│   ├── index.php                 # Admin dashboard
│   ├── login.php                 # Admin sign-in
│   └── logout.php                # Sign out
├── api/
│   ├── admin-bookings.php        # Admin booking list/status updates
│   ├── availability.php          # Available visit slots
│   ├── booking-lookup.php        # Public booking lookup by reference
│   ├── bookings.php              # Public booking submission
│   └── dashboard-stats.php       # Admin metrics and today's schedule
├── assets/
│   ├── css/
│   │   ├── style.css             # Admin and staff login styling
│   │   ├── print.css             # Print / Save-as-PDF report styling
│   │   └── visitor.css           # Public visitor booking page styling
│   └── js/
│       ├── app.js                # Visitor page interactions
│       ├── track.js              # Booking tracking page interactions
│       └── admin.js              # Admin dashboard interactions
├── config/
│   ├── config.php                # Database and app settings
│   └── database.php              # PDO database connection
├── database/schema.sql           # Database tables
├── includes/
│   ├── bootstrap.php             # Sessions, CSRF, helpers
│   └── functions.php             # Scheduling helpers
├── scripts/create_admin.php      # CLI administrator creation
├── index.php                     # Public visitor dashboard
└── track-booking.php             # Public booking tracking page
```

## Admin workflow

1. Visitor submits a request. New bookings start in the hidden **Pending** state.
2. Pending and Rescheduled requests block the selected 35-minute slot.
3. Staff can mark a booking as **Done**, **Cancelled**, or **Rescheduled**.
4. Cancelling a booking releases its time slot. A cancelled booking can be moved back to an active status only if the slot is still free.
5. Confirming a booking (Done) keeps the slot booked in the visitor dashboard, and Done bookings remain in reports and count toward the organizer's pax history.
6. The admin booking table can be sorted by pax and shows each organizer's total pax from prior Done visits, matched by contact email.
7. The **Visitor sources** section ranks every school/organization by the visitors and buses it has brought in, and highlights the **top tour operator** (the organizer/contact person) along with a leaderboard. Both use bookings marked **Done**, so totals reflect completed museum visits.
8. The dashboard toolbar provides **Export CSV** (summary metrics, weekly activity, visitor sources, and today's schedule) and **Print / PDF**, which opens the browser print dialog with a print-only report layout. Use the browser's "Save as PDF" destination to download a PDF copy. The bookings panel also has **Export bookings** for the currently filtered booking list.

## Important configuration notes

- Change the database credentials in `config/config.php` before deployment.
- Create individual administrator accounts with `scripts/create_admin.php`; do not share accounts.
- Use HTTPS and a production-ready web server before exposing the application publicly.
- The page uses Google Fonts and an Unsplash image for its visual treatment. If the machine has no internet access, the system functionality still works; the fonts and hero image fall back to system fonts/background styling.
- The current application does not send email or SMS notifications. Visitors can keep their booking reference and use the public tracking form to check its status.
- The current application does not enforce a maximum visitor count per group or a maximum bus count per slot. Add those rules after the museum confirms its capacity policy.

## Security included in this starter

- PDO prepared statements
- Password hashing and verification
- Session-based admin authentication
- Session ID regeneration after login
- CSRF checks on booking and admin status changes
- Server-side validation of dates, days, times, and form values
- Transactional per-day locking to prevent two simultaneous requests from claiming the same slot

This is a working starter application. Have the museum validate its operational policies and have the system reviewed before using it for real visitor records.
