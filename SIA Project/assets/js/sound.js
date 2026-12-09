(() => {
  'use strict';

  let audioCtx = null;

  function playClickSound() {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    try {
      if (!audioCtx) audioCtx = new AudioCtor();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(440, now + 0.09);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.16, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.13);
    } catch (_) {}
  }

  const buttonSelector = [
    'button',
    'a.btn',
    'a.button',
    'a.header-cta',
    'a.track-back',
    'a.track-btn-outline',
    '[role="button"]',
  ].join(', ');

  document.addEventListener('click', (event) => {
    const target = event.target.closest(buttonSelector);
    if (!target) return;
    playClickSound();
  }, true);
})();
