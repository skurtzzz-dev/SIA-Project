<?php
require_once __DIR__ . '/includes/functions.php';
$appConfig = require __DIR__ . '/config/config.php';
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="csrf-token" content="<?= e(csrf_token()) ?>">
  <title><?= e($appConfig['app']['name']) ?></title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Playfair+Display:wght@600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="assets/css/style.css">
</head>
<body class="public-page">
  <header class="site-header">
    <a class="brand" href="index.php" aria-label="Museum home">
      <span class="brand-mark">M</span>
      <span><strong>Museum</strong><small>VISIT BOOKING</small></span>
    </a>
    <nav class="header-nav">
      <a href="#how-it-works">How it works</a>
      <a class="nav-admin" href="admin/login.php">Staff login <span aria-hidden="true">↗</span></a>
    </nav>
  </header>

  <main>
    <section class="hero">
      <div class="hero-copy">
        <span class="eyebrow"><span class="eyebrow-dot"></span> PLAN YOUR MUSEUM VISIT</span>
        <h1>Make room for<br><em>curiosity.</em></h1>
        <p>Reserve a guided group visit in a few simple steps. Check the schedule, choose an open time, and send your booking request to the museum team.</p>
        <div class="hero-meta">
          <div><span class="meta-icon">◷</span><span><strong>8:00 AM – 7:00 PM</strong><small>Thursday to Sunday</small></span></div>
          <div><span class="meta-icon">35</span><span><strong>35 minutes</strong><small>Per group visit</small></span></div>
        </div>
      </div>
      <div class="hero-art" role="img" aria-label="Museum gallery interior">
        <div class="art-caption"><span>DISCOVER • LEARN • EXPERIENCE</span><strong>Your next museum visit starts here.</strong></div>
      </div>
    </section>

    <section class="booking-layout" id="booking">
      <div class="section-intro">
        <span class="eyebrow">RESERVATION REQUEST</span>
        <h2>Book your group visit</h2>
        <p>Fill out your group details, then select an available date and time. Your request will be reviewed by museum staff.</p>
        <div class="notice-card">
          <span class="notice-icon">i</span>
          <div><strong>Before you book</strong><p>Museum visits are available Thursday through Sunday. Each group is assigned a 35-minute time slot. Requests are pending until approved by museum staff.</p></div>
        </div>
        <div class="lookup-card">
          <div class="lookup-icon">⌕</div>
          <div class="lookup-copy"><strong>Already submitted a request?</strong><span>Check your booking status using your reference number.</span></div>
          <div class="lookup-form"><input id="lookup-reference" type="text" placeholder="MUS-YYMMDD-XXXXXX" aria-label="Booking reference"><button id="lookup-button" class="button button-outline" type="button">Track</button></div>
          <div id="lookup-result" class="lookup-result" aria-live="polite"></div>
        </div>
      </div>

      <div class="form-card">
        <div class="form-heading"><div><span class="step-label">01 / GROUP DETAILS</span><h3>Tell us about your group</h3></div><span class="form-step">1 of 2</span></div>
        <form id="booking-form" novalidate>
          <div class="form-grid">
            <label class="field"><span>Visitor category <b>*</b></span><select name="category" required><option value="">Select category</option><option value="Local">Local</option><option value="Foreign">Foreign</option></select></label>
            <label class="field"><span>School / organization name <b>*</b></span><input name="organization_name" maxlength="180" required placeholder="e.g. Central High School"></label>
            <label class="field"><span>Organizer / contact person <b>*</b></span><input name="organizer_name" maxlength="140" required placeholder="Full name"></label>
            <label class="field"><span>Number of visitors <b>*</b></span><input name="visitor_count" type="number" min="1" max="5000" required placeholder="e.g. 40"></label>
            <label class="field"><span>Number of buses</span><input name="bus_count" type="number" min="0" max="100" value="0" required></label>
          </div>

          <div class="form-divider"></div>
          <div class="form-heading schedule-heading"><div><span class="step-label">02 / VISIT SCHEDULE</span><h3>Choose your date and time</h3></div><span class="form-step">2 of 2</span></div>
          <label class="field date-field"><span>Preferred visit date <b>*</b></span><input id="visit-date" name="visit_date" type="date" required></label>
          <div class="slot-header"><span>Available time slots <b>*</b></span><span class="slot-note">35 minutes per group</span></div>
          <div id="slots-container" class="slots-grid"><div class="slots-empty">Select a visit date to view available time slots.</div></div>
          <input type="hidden" name="start_time" id="selected-time">
          <div class="selected-slot" id="selected-slot" hidden><span class="selected-check">✓</span><span><small>SELECTED TIME</small><strong id="selected-slot-label"></strong></span><button type="button" id="clear-slot" aria-label="Clear selected time">×</button></div>
          <div class="form-footnote"><span class="lock-icon">▣</span> Your details are handled securely and used only for visit coordination.</div>
          <button class="button button-primary button-submit" id="submit-booking" type="submit">Submit booking request <span>→</span></button>
          <p class="form-message" id="form-message" role="status" aria-live="polite"></p>
        </form>
      </div>
    </section>

    <section class="how-section" id="how-it-works">
      <div class="how-heading"><span class="eyebrow">SIMPLE BY DESIGN</span><h2>How booking works</h2></div>
      <div class="steps-grid">
        <article class="step-card"><span class="step-number">01</span><div class="step-icon">▤</div><h3>Share your details</h3><p>Tell us your organization, organizer, visitor count, and transport details.</p></article>
        <article class="step-card"><span class="step-number">02</span><div class="step-icon">▦</div><h3>Pick a time</h3><p>Choose an available date and a 35-minute visit slot on an operating day.</p></article>
        <article class="step-card"><span class="step-number">03</span><div class="step-icon">✓</div><h3>Wait for approval</h3><p>Keep your booking reference and check back for the museum team's decision.</p></article>
      </div>
    </section>
  </main>

  <footer class="site-footer"><a class="brand brand-footer" href="index.php"><span class="brand-mark">M</span><span><strong>Museum</strong><small>VISIT BOOKING</small></span></a><p>Thoughtful visits. Meaningful discoveries.</p><span>© <?= date('Y') ?> Museum Booking System</span></footer>

  <div class="modal-backdrop" id="success-modal" hidden>
    <div class="success-modal" role="dialog" aria-modal="true" aria-labelledby="success-title">
      <button class="modal-close" id="close-modal" aria-label="Close">×</button>
      <div class="success-symbol">✓</div><span class="eyebrow">REQUEST RECEIVED</span><h2 id="success-title">Your visit is on its way.</h2>
      <p>Your booking request has been submitted. It will remain pending until museum staff review it.</p>
      <div class="reference-panel"><small>YOUR BOOKING REFERENCE</small><strong id="success-reference"></strong><button type="button" id="copy-reference" class="copy-button">Copy reference</button></div>
      <button class="button button-primary modal-done" id="done-modal" type="button">Done</button>
    </div>
  </div>
  <script src="assets/js/app.js"></script>
</body>
</html>
