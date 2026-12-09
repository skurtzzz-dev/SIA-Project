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
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,600;0,700;1,600;1,700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="assets/css/visitor.css">
</head>
<body class="public-page">
  <header class="site-header">
    <div class="wrap">
      <a class="brand" href="index.php" aria-label="Intramuros Light and Sound Museum home">
        <img class="brand-logo" src="assets/pictures/LIGHTS AND SOUND MUSEUM LOGO.png" alt="Lights and Sound Museum logo">
        <span><strong>Intramuros Light and Sound Museum</strong><small>VISIT BOOKING</small></span>
      </a>
      <nav class="header-nav">
        <a href="#booking">Plan a visit</a>
        <a href="#gallery">The museum</a>
        <a href="#how-it-works">How it works</a>
        <a href="track-booking.php">Track booking</a>
        <a class="header-cta" href="#booking">Book</a>
      </nav>
    </div>
  </header>

  <main id="top">
    <section class="hero">
      <div class="hero-media">
        <img src="assets/pictures/track-hero.jpg" alt="Museum gallery interior">
      </div>
      <div class="wrap">
        <div class="hero-content">
          <span class="kicker">PLAN YOUR MUSEUM VISIT</span>
          <h1>Make room for<br><em>curiosity.</em></h1>
          <p>Reserve a guided group visit in a few simple steps. Check the schedule, choose an open time, and send your request to the museum team.</p>
          <div class="hero-actions">
            <a class="btn btn-primary" href="#booking">Book a group visit <span aria-hidden="true">→</span></a>
            <a class="btn btn-line" href="track-booking.php">Track a booking <span aria-hidden="true">→</span></a>
          </div>
          <div class="hero-meta">
            <div><small>OPEN</small><strong>Thursday – Sunday</strong></div>
            <div><small>HOURS</small><strong>8:00 AM – 7:00 PM</strong></div>
            <div><small>VISIT LENGTH</small><strong>35 minutes per group</strong></div>
          </div>
        </div>
      </div>
    </section>

    <section class="booking" id="booking">
      <div class="wrap">
        <div class="booking-panel">
          <aside class="booking-aside">
            <span class="kicker">RESERVATION REQUEST</span>
            <h2>Book your<br><em>group visit.</em></h2>
            <p>Fill out your group details, then select an available date and time. Your request is reviewed by museum staff before it is confirmed.</p>

            <div class="editorial-note">
              <strong>Before you book</strong>
              <p>Visits run Thursday through Sunday, with a 35-minute slot per group. Requests stay pending until approved by museum staff.</p>
            </div>

          </aside>

          <div class="booking-form">
            <form id="booking-form" novalidate>
              <div class="form-top">
                <div>
                  <h3>Reservation details</h3>
                  <p>Complete both sections to send your request.</p>
                </div>
                <span class="form-tag">Group booking</span>
              </div>

              <div class="form-errors" id="form-errors" role="alert" tabindex="-1" hidden>
                <strong id="form-errors-title">Please check the highlighted fields.</strong>
                <ul id="form-error-list"></ul>
              </div>

              <div class="form-step"><span class="big">01</span><h4>Group details</h4></div>
              <div class="form-grid">
                <label class="field">
                  <span>Visitor category <b>*</b></span>
                  <select name="category" required>
                    <option value="">Select category</option>
                    <option value="Local">Local</option>
                    <option value="Foreign">Foreign</option>
                  </select>
                  <small class="field-error" id="error-category"></small>
                </label>
                <label class="field">
                  <span>School / organization <b>*</b></span>
                  <input name="organization_name" type="text" maxlength="180" required placeholder="e.g. Central High School">
                  <small class="field-error" id="error-organization_name"></small>
                </label>
                <label class="field">
                  <span>Organizer / contact person <b>*</b></span>
                  <input name="organizer_name" type="text" maxlength="140" required placeholder="Full name">
                  <small class="field-error" id="error-organizer_name"></small>
                </label>
                <label class="field">
                  <span>Contact number <b>*</b></span>
                  <input name="contact_number" type="tel" maxlength="11" inputmode="numeric" pattern="[0-9]*" required placeholder="e.g. 09171234567" autocomplete="tel">
                  <small class="field-error" id="error-contact_number"></small>
                </label>
                <label class="field">
                  <span>Contact email <b>*</b></span>
                  <input name="contact_email" type="email" maxlength="180" required placeholder="e.g. name@example.com" autocomplete="email">
                  <small class="field-error" id="error-contact_email"></small>
                </label>
                <label class="field">
                  <span>Number of visitors <b>*</b></span>
                  <input name="visitor_count" type="number" min="1" max="5000" required placeholder="e.g. 40">
                  <small class="field-error" id="error-visitor_count"></small>
                </label>
                <label class="field full">
                  <span>Number of buses</span>
                  <input name="bus_count" type="number" min="0" max="100" value="0">
                  <small class="field-error" id="error-bus_count"></small>
                </label>
              </div>

              <hr class="rule">

              <div class="form-step"><span class="big">02</span><h4>Visit schedule</h4></div>
              <label class="field">
                <span>Preferred visit date <b>*</b></span>
                <input id="visit-date" name="visit_date" type="date" required>
                <small class="field-error" id="error-visit_date"></small>
              </label>

              <div class="slot-head">
                <strong>Available time slots <b style="color:var(--red)">*</b></strong>
                <small>35 minutes per group</small>
              </div>
              <div id="slots-container" class="slots-grid">
                <div class="slots-empty">Select a visit date to view available time slots.</div>
              </div>
              <p class="field-error slots-error" id="error-start_time"></p>
              <input type="hidden" name="start_time" id="selected-time">

              <div class="selected-slot" id="selected-slot" hidden>
                <span class="tick" aria-hidden="true">✓</span>
                <span><small>SELECTED TIME</small><strong id="selected-slot-label"></strong></span>
                <button type="button" id="clear-slot" aria-label="Clear selected time">×</button>
              </div>

              <div class="footnote">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>
                Your details are handled securely and used only for visit coordination.
              </div>

              <div class="form-foot">
                <p>Requests remain pending until museum staff review them.</p>
                <button class="submit" id="submit-booking" type="submit">Submit request <span aria-hidden="true">→</span></button>
              </div>
              <p class="form-message" id="form-message" role="status" aria-live="polite"></p>
            </form>
          </div>
        </div>
      </div>
    </section>

    <section class="gallery" id="gallery">
      <div class="wrap">
        <div class="gallery-head">
          <div>
            <span class="kicker">THE MUSEUM</span>
            <h2>Spaces worth slowing down for.</h2>
          </div>
          <p>Galleries, courtyards, and collections — a setting designed for curiosity at every age.</p>
        </div>
        <div class="gallery-grid">
          <figure class="gcard">
            <img src="assets/pictures/3.jpg" alt="Historic museum building facade">
            <figcaption><small>GALLERY 01</small><strong>The historic facade</strong></figcaption>
          </figure>
          <figure class="gcard">
            <img src="assets/pictures/1.jpg" alt="Noli Me Tángere historical exhibit hall">
            <figcaption><small>EXHIBIT</small><strong>Noli Me Tángere hall</strong></figcaption>
          </figure>
          <figure class="gcard">
            <img src="assets/pictures/2.jpg" alt="Scholar study and heritage archives diorama">
            <figcaption><small>COLLECTION</small><strong>The study &amp; archives</strong></figcaption>
          </figure>
        </div>
      </div>
    </section>

    <section class="how" id="how-it-works">
      <div class="wrap">
        <div class="how-intro">
          <span class="kicker">SIMPLE BY DESIGN</span>
          <h2>How booking works.</h2>
          <p>Three calm steps between your group and a guided museum visit.</p>
        </div>
        <div class="how-list">
          <div class="how-row">
            <span class="n">01</span>
            <div><h3>Share your details</h3><p>Tell us your organization, contact person, visitor count, and transport details.</p></div>
          </div>
          <div class="how-row">
            <span class="n">02</span>
            <div><h3>Pick a time</h3><p>Choose an available date and a 35-minute visit slot on an operating day.</p></div>
          </div>
          <div class="how-row">
            <span class="n">03</span>
            <div><h3>Wait for approval</h3><p>Keep your booking reference and check back for the museum team's decision.</p></div>
          </div>
        </div>
      </div>
    </section>
  </main>

  <footer class="site-footer" id="contact">
    <div class="wrap">
      <div class="footer-top">
        <div>
          <a class="brand" href="index.php">
            <span><strong>Intramuros Light and Sound Museum</strong><small>VISIT BOOKING</small></span>
          </a>
          <p>Thoughtful visits. Meaningful discoveries. Guided group visits Thursday through Sunday.</p>
          <div class="footer-logos">
            <img src="assets/pictures/LIGHTS AND SOUND MUSEUM LOGO.png" alt="Lights and Sound Museum logo">
            <img src="assets/pictures/TIEZA LOGO.png" alt="TIEZA logo">
          </div>
        </div>
        <div class="fcol">
          <h4>VISIT</h4>
          <span>Mon–Wed · Closed</span>
          <span>Thu–Sun · 8:00 AM – 7:00 PM</span>
          <span>35 minutes per group</span>
        </div>
        <div class="fcol">
          <h4>CONTACT</h4>
          <span>Sta. Lucia St. Corner Victoria St. Intramuros, Manila</span>
          <a href="tel:+63285242827">(+632) 8524-2827</a>
          <a href="mailto:lightsandsoundmuseum@tieza.gov.ph">lightsandsoundmuseum@tieza.gov.ph</a>
          <a href="https://www.tieza.gov.ph" target="_blank" rel="noopener">www.tieza.gov.ph</a>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© <?= date('Y') ?> Intramuros Light and Sound Museum</span>
        <span>Guided group visits · Thursday to Sunday</span>
      </div>
    </div>
  </footer>

  <div class="modal-backdrop" id="success-modal" hidden>
    <div class="success-modal" role="dialog" aria-modal="true" aria-labelledby="success-title">
      <button class="modal-close" id="close-modal" aria-label="Close">×</button>
      <div class="success-symbol">✓</div><span class="eyebrow">REQUEST RECEIVED</span><h2 id="success-title">Your visit is on its way.</h2>
      <p>Your booking request has been submitted. It will remain pending until museum staff review it.</p>
      <div class="reference-panel"><small>YOUR BOOKING REFERENCE</small><strong id="success-reference"></strong><button type="button" id="copy-reference" class="copy-button">Copy reference</button></div>
      <button class="button button-primary modal-done" id="done-modal" type="button">Done</button>
    </div>
  </div>
  <script src="assets/js/sound.js"></script>
  <script src="assets/js/app.js"></script>
</body>
</html>
