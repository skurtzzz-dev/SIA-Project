<?php
require_once __DIR__ . '/includes/functions.php';
$appConfig = require __DIR__ . '/config/config.php';
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="Track the status of a museum group visit booking request using your reference number.">
  <meta name="theme-color" content="#12201a">
  <title>Track a Booking | <?= e($appConfig['app']['name']) ?></title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,600;0,700;1,600;1,700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="assets/css/visitor.css">
</head>
<body class="public-page track-page">
  <section class="track-hero">
    <div class="track-hero-media" aria-hidden="true">
      <img src="assets/pictures/track-hero.jpg" alt="">
    </div>

    <header class="track-topbar">
      <div class="wrap">
        <a class="brand" href="index.php" aria-label="Intramuros Light and Sound Museum home">
          <img class="brand-logo" src="assets/pictures/LIGHTS AND SOUND MUSEUM LOGO.png" alt="Lights and Sound Museum logo">
          <span><strong>Intramuros Light and Sound Museum</strong><small>VISIT BOOKING</small></span>
        </a>
        <a class="track-back" href="index.php"><span aria-hidden="true">←</span> Back to booking</a>
      </div>
    </header>

    <div class="wrap track-hero-inner">
      <div class="track-hero-copy">
        <span class="kicker">BOOKING TRACKER</span>
        <h1>Track your<br><em>visit request.</em></h1>
        <p>Enter the reference from your confirmation to check the latest status of your group visit.</p>
        <div class="track-hero-hint">
          <span>REFERENCE FORMAT</span>
          <strong>MUS-YYMMDD-XXXXXX</strong>
        </div>
      </div>
    </div>
  </section>

  <main class="track-main">
    <section class="track-section">
      <div class="wrap">
        <div class="track-card" id="track-card">
          <div id="track-lookup-view" class="track-lookup-view">
            <div class="track-card-head">
              <div>
                <span class="track-card-eyebrow">LOOK UP A REQUEST</span>
                <h2>Check your booking</h2>
              </div>
              <span class="track-card-badge">Private lookup</span>
            </div>

            <form id="track-form" class="track-form" novalidate>
              <label class="track-field" for="track-reference">
                <span class="track-field-label">Booking reference</span>
                <div class="track-input-row">
                  <span class="track-input">
                    <svg class="track-input-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <circle cx="11" cy="11" r="7"></circle>
                      <path d="m20 20-3.6-3.6"></path>
                    </svg>
                    <input id="track-reference" name="reference" type="text" maxlength="32" required autocomplete="off" spellcheck="false" placeholder="MUS-YYMMDD-XXXXXX">
                  </span>
                  <button class="track-submit" id="track-button" type="submit">Check booking status <span aria-hidden="true">→</span></button>
                </div>
                <small class="field-error" id="track-error"></small>
              </label>
            </form>

            <div class="track-ref-help">
              <button type="button" class="track-help-toggle" id="track-help-toggle" aria-expanded="true" aria-controls="track-help-callout">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="9"></circle>
                  <path d="M12 16v-4"></path>
                  <path d="M12 8h.01"></path>
                </svg>
                <span>Where can I find my reference?</span>
              </button>
              <div class="track-help-callout" id="track-help-callout">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="9"></circle>
                  <path d="M12 16v-4"></path>
                  <path d="M12 8h.01"></path>
                </svg>
                <span>Find this reference in your booking confirmation email or the confirmation screen shown after submitting your request. Need help? Contact <a href="mailto:lightsandsoundmuseum@tieza.gov.ph">lightsandsoundmuseum@tieza.gov.ph</a>.</span>
              </div>
            </div>

            <noscript>
              <p class="track-noscript">This lookup needs JavaScript enabled. You can also contact <a href="mailto:lightsandsoundmuseum@tieza.gov.ph">lightsandsoundmuseum@tieza.gov.ph</a> for help with your booking.</p>
            </noscript>
          </div>

          <div id="track-result" class="track-result" aria-live="polite" hidden></div>
        </div>

        <section class="track-how" aria-label="How status works">
          <span class="track-how-eyebrow">HOW STATUS WORKS</span>
          <ol class="track-how-grid">
            <li>
              <span class="track-how-num">01</span>
              <div>
                <strong>Request received</strong>
                <small>Your booking is logged with a reference.</small>
              </div>
            </li>
            <li>
              <span class="track-how-num">02</span>
              <div>
                <strong>Staff review</strong>
                <small>The museum team checks the date and schedule.</small>
              </div>
            </li>
            <li>
              <span class="track-how-num">03</span>
              <div>
                <strong>Decision posted</strong>
                <small>Return here anytime to see the final status.</small>
              </div>
            </li>
          </ol>
        </section>
      </div>
    </section>
  </main>

  <footer class="track-footer">
    <div class="wrap">
      <span>© <?= date('Y') ?> Intramuros Light and Sound Museum</span>
      <span><a href="index.php">Book a group visit</a></span>
    </div>
  </footer>

  <script src="assets/js/sound.js"></script>
  <script src="assets/js/track.js"></script>
</body>
</html>
