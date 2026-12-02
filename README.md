# Museum Booking and Scheduling System

A PHP 8 + MariaDB/MySQL web application with two interfaces:

- **Visitor dashboard:** view available slots, submit a group booking, receive a reference number, and check booking status.
- **Admin (staff) dashboard:** view visitor totals, weekly activity, today's schedule, manage bookings, and update reservation status.

The UI uses a **light theme** across both dashboards.

## Quick access (this machine)

| Item | Value |
| --- | --- |
| Visitor dashboard | http://localhost/SIA%20Project/ |
| Staff sign in | http://localhost/SIA%20Project/admin/login.php |
| phpMyAdmin | http://localhost/phpmyadmin |
| Staff username | `root` |
| Staff password | `1234` |
| Database name | `museum_booking` |
| Database user / password | `root` / `root1234` |

> The folder name contains a space, so the URL uses `%20` (`SIA%20Project`).

## What is installed here

- **XAMPP** at `D:\xampp`
  - Apache (listening on port 80)
  - MariaDB 10.4 (listening on port 3306)
  - PHP 8.0.30
- Apache and MariaDB are started manually (see below). MariaDB's `root` account on this machine uses the password `root1234`.

## How to run it

### 1. Start the services

Open the **XAMPP Control Panel** (`D:\xampp\xampp-control.exe`) and click **Start** for:

- **Apache**
- **MySQL** (this is MariaDB in XAMPP)

Alternative: run the batch files in `D:\xampp`:

```bat
D:\xampp\apache_start.bat
D:\xampp\mysql_start.bat
```

### 2. Open the app

- Visitor dashboard: http://localhost/SIA%20Project/
- Staff sign in: http://localhost/SIA%20Project/admin/login.php

Sign in with username `root` and password `1234`.

### 3. Where the files live

The web server serves the project from:

```text
D:\xampp\htdocs\SIA Project
```

A copy also exists on the Desktop at
`C:\Users\Kurt\Desktop\PUP Coding Files\3rd Year\SIA Project`.
If you edit the Desktop copy, copy the changed files into `D:\xampp\htdocs\SIA Project` so the browser shows the latest version (the two folders are separate).

### Run with PHP's built-in server (optional)

If you prefer not to use Apache, run this from the project folder:

```bat
D:\xampp\php\php.exe -S localhost:8000
```

Then open http://localhost:8000/ (visitor) and http://localhost:8000/admin/login.php (staff).

The built-in server is for local development only.

## Database configuration

Database and app settings are in `config/config.php`:

```php
'db' => [
    'host' => '127.0.0.1',
    'port' => 3306,
    'database' => 'museum_booking',
    'username' => 'root',
    'password' => 'root1234',
    'charset' => 'utf8mb4',
],
```

If your MariaDB/MySQL root password is different, update `password` here. The connection is created in `config/database.php` using PDO.

### Fresh install / re-importing the database

1. Open http://localhost/phpmyadmin.
2. Import `database/schema.sql`. It creates the `museum_booking` database, its tables, and a default staff account.
3. Open http://localhost/SIA%20Project/admin/login.php and sign in with `root` / `1234`.

`database/schema.sql` is safe to re-run: it uses `CREATE TABLE IF NOT EXISTS` and upserts the default staff account.

## Managing staff accounts

The default account seeded by `schema.sql` is:

- Username: `root`
- Password: `1234`

To create additional staff accounts (password must be at least 10 characters):

```bat
D:\xampp\php\php.exe scripts\create_admin.php <username> <password>
```

To change the password in phpMyAdmin instead, generate a hash with PHP and update the `admins` table:

```bat
D:\xampp\php\php.exe -r "echo password_hash('your-new-password', PASSWORD_DEFAULT);"
```

Then run in phpMyAdmin:

```sql
UPDATE admins SET password_hash = '<paste-the-hash-here>' WHERE username = 'root';
```

Do not store plain-text passwords in the database; the application verifies them with `password_verify()`.

## Built-in scheduling rules

- Operating days: Thursday, Friday, Saturday, and Sunday.
- Operating hours: 8:00 AM to 7:00 PM.
- Visit duration: 35 minutes per group.
- Slots are generated back-to-back, starting at 8:00 AM.
- The final complete slot is 5:55 PM–6:30 PM. The remaining 30 minutes are unused because another 35-minute visit would extend past closing.
- Pending and Confirmed bookings reserve their time slots. Cancelled and Completed bookings do not block a slot.
- The booking form accepts 1–5,000 visitors and 0–100 buses; change these bounds in `api/bookings.php` if needed.
- The museum can only be booked for future dates. Same-day slots that have already started are unavailable.

## Main folders and files

```text
SIA Project/
├── admin/
│   ├── index.php                 # Admin dashboard
│   ├── login.php                 # Staff sign in
│   └── logout.php                # Sign out
├── api/
│   ├── admin-bookings.php        # Admin booking list/status updates
│   ├── availability.php          # Available visit slots
│   ├── booking-lookup.php        # Public booking lookup by reference
│   ├── bookings.php              # Public booking submission
│   └── dashboard-stats.php       # Admin metrics and today's schedule
├── assets/
│   ├── css/style.css             # Responsive styling (light theme)
│   └── js/
│       ├── app.js                # Visitor page interactions
│       └── admin.js              # Admin dashboard interactions
├── config/
│   ├── config.php                # Database and app settings
│   └── database.php              # PDO database connection
├── database/schema.sql           # Database tables + default staff account
├── includes/
│   ├── bootstrap.php             # Sessions, CSRF, helpers
│   └── functions.php             # Scheduling helpers
├── scripts/create_admin.php      # CLI administrator creation
├── index.php                     # Public visitor dashboard
└── .htaccess
```

## Admin workflow

1. Visitor submits a request. New bookings have **Pending** status.
2. Pending and Confirmed requests block the selected 35-minute slot.
3. Staff can change the booking to **Confirmed**, **Cancelled**, or **Completed**.
4. Cancelling a booking releases its time slot. A cancelled booking can be changed back to Pending or Confirmed only if the slot is still free.
5. Completed bookings remain in reports but do not block a slot.
6. Staff can **permanently delete** a booking with the **Delete** button in the booking table (a confirmation prompt appears first). Deleting a booking also removes its status history and releases its time slot.

## Troubleshooting

- **"Database connection failed. Check config/config.php and make sure MySQL is running."**
  - Make sure MySQL/MariaDB is started in the XAMPP Control Panel.
  - Confirm the password in `config/config.php` matches your database root password (on this machine it is `root1234`).
- **Page loads a directory listing or 404**
  - Make sure the files are in `D:\xampp\htdocs\SIA Project` and Apache is running.
  - Use `http://localhost/SIA%20Project/` (the space must be `%20`).
- **Port 80 already in use**
  - Stop the other program using port 80, or change Apache's port in XAMPP and update the URL.

## Security notes

This is a local development setup. Before sharing or deploying:

- Change the default staff password (`root` / `1234`) and the database password.
- Create individual administrator accounts; do not share one account.
- Use HTTPS and a production-ready web server.
- The visitor booking pages remain public by design; admin pages require a session login.
- The application does not send email or SMS notifications; visitors track bookings using their reference number.
