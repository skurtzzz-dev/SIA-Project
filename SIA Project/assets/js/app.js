(() => {
  'use strict';
  const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
  const form = document.getElementById('booking-form');
  const dateInput = document.getElementById('visit-date');
  const slotsContainer = document.getElementById('slots-container');
  const selectedTime = document.getElementById('selected-time');
  const selectedBox = document.getElementById('selected-slot');
  const selectedLabel = document.getElementById('selected-slot-label');
  const message = document.getElementById('form-message');
  const submitButton = document.getElementById('submit-booking');
  const modal = document.getElementById('success-modal');
  let currentSlots = [];
  let slotRequestId = 0;

  const today = new Date();
  const localToday = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  dateInput.min = localToday;

  const errorSummary = document.getElementById('form-errors');
  const errorSummaryTitle = document.getElementById('form-errors-title');
  const errorList = document.getElementById('form-error-list');

  const fieldLabels = {
    category: 'Visitor category',
    organization_name: 'School / organization',
    organizer_name: 'Organizer / contact person',
    contact_number: 'Contact number',
    contact_email: 'Contact email',
    visitor_count: 'Number of visitors',
    bus_count: 'Number of buses',
    visit_date: 'Preferred visit date',
    start_time: 'Time slot',
  };

  function fieldByName(name) {
    return form.elements.namedItem(name);
  }

  function focusField(name) {
    if (name === 'start_time') {
      slotsContainer.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const firstSlot = slotsContainer.querySelector('.slot-button:not(:disabled)');
      if (firstSlot) firstSlot.focus({ preventScroll: true });
      return;
    }
    const field = fieldByName(name);
    if (!field) return;
    field.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (typeof field.focus === 'function') field.focus({ preventScroll: true });
  }

  function clearFieldError(name) {
    const field = fieldByName(name);
    const error = document.getElementById('error-' + name);
    if (field) {
      field.removeAttribute('aria-invalid');
      field.removeAttribute('aria-describedby');
      const wrapper = field.closest('.field');
      if (wrapper) wrapper.classList.remove('is-invalid');
    }
    if (name === 'start_time') slotsContainer.classList.remove('is-invalid');
    if (error) {
      error.textContent = '';
      error.classList.remove('show');
    }
    if (errorList && name) {
      const link = errorList.querySelector('[data-field="' + name + '"]');
      if (link) {
        const item = link.closest('li');
        if (item) item.remove();
      }
      if (!errorList.children.length && errorSummary) errorSummary.hidden = true;
    }
  }

  function clearAllErrors() {
    Object.keys(fieldLabels).forEach(clearFieldError);
    if (errorSummary) errorSummary.hidden = true;
    if (errorList) errorList.innerHTML = '';
    message.textContent = '';
    message.className = 'form-message';
  }

  function showErrors(errors, headline) {
    Object.keys(fieldLabels).forEach(clearFieldError);
    if (!errorList) return;
    errorList.innerHTML = '';
    errors.forEach(({ name, msg }) => {
      if (name && fieldLabels[name]) {
        const field = fieldByName(name);
        const error = document.getElementById('error-' + name);
        if (field) {
          field.setAttribute('aria-invalid', 'true');
          if (error) field.setAttribute('aria-describedby', 'error-' + name);
          const wrapper = field.closest('.field');
          if (wrapper) wrapper.classList.add('is-invalid');
        }
        if (name === 'start_time') slotsContainer.classList.add('is-invalid');
        if (error) {
          error.textContent = msg;
          error.classList.add('show');
        }
      }
      const li = document.createElement('li');
      if (name && fieldLabels[name]) {
        const link = document.createElement('button');
        link.type = 'button';
        link.className = 'error-link';
        link.dataset.field = name;
        link.textContent = msg;
        li.appendChild(link);
      } else {
        li.textContent = msg;
      }
      errorList.appendChild(li);
    });
    if (errorSummaryTitle) errorSummaryTitle.textContent = headline || 'Please check the highlighted fields.';
    if (errorSummary) {
      errorSummary.hidden = false;
      errorSummary.scrollIntoView({ behavior: 'smooth', block: 'center' });
      errorSummary.focus({ preventScroll: true });
    }
  }

  function validateBooking(payload) {
    const errors = [];
    const add = (name, msg) => errors.push({ name, msg });

    if (!['Local', 'Foreign'].includes(payload.category)) add('category', 'Choose Local or Foreign as the visitor category.');

    if (!payload.organization_name) add('organization_name', 'Enter your school or organization name.');
    else if (payload.organization_name.length > 180) add('organization_name', 'Organization name must be 180 characters or fewer.');

    if (!payload.organizer_name) add('organizer_name', 'Enter the organizer / contact person.');
    else if (payload.organizer_name.length > 140) add('organizer_name', 'Organizer name must be 140 characters or fewer.');

    if (!payload.contact_number) add('contact_number', 'Enter a contact number.');
    else if (!/^\d+$/.test(payload.contact_number)) add('contact_number', 'Contact number must contain digits only.');
    else if (payload.contact_number.length > 11) add('contact_number', 'Contact number must be 11 digits or fewer.');

    if (!payload.contact_email) add('contact_email', 'Enter a contact email address.');
    else if (payload.contact_email.length > 180) add('contact_email', 'Contact email must be 180 characters or fewer.');
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.contact_email)) add('contact_email', 'Enter a valid contact email address.');

    if (!payload.visitor_count || !Number.isInteger(payload.visitor_count) || payload.visitor_count < 1 || payload.visitor_count > 5000) {
      add('visitor_count', 'Visitor count must be between 1 and 5,000.');
    }

    if (!Number.isInteger(payload.bus_count) || payload.bus_count < 0 || payload.bus_count > 100) {
      add('bus_count', 'Bus count must be between 0 and 100.');
    }

    if (!payload.visit_date) {
      add('visit_date', 'Choose a preferred visit date.');
    } else {
      const chosen = new Date(payload.visit_date + 'T00:00:00');
      const todayDate = new Date();
      todayDate.setHours(0, 0, 0, 0);
      if (Number.isNaN(chosen.getTime())) {
        add('visit_date', 'Choose a valid visit date.');
      } else if (chosen < todayDate) {
        add('visit_date', 'Choose a future visit date.');
      } else if (![0, 4, 5, 6].includes(chosen.getDay())) {
        add('visit_date', 'Visits are available Thursday through Sunday.');
      }
    }

    if (!payload.start_time) add('start_time', 'Select an available time slot.');

    return errors;
  }

  const liveValidators = {
    contact_number(value) {
      if (!value) return '';
      if (!/^\d+$/.test(value)) return 'Contact number must contain digits only.';
      if (value.length > 11) return 'Contact number must be 11 digits or fewer.';
      return '';
    },
    contact_email(value) {
      if (!value) return '';
      if (value.length > 180) return 'Contact email must be 180 characters or fewer.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Enter a valid email address (e.g. name@example.com).';
      return '';
    },
  };

  function setLiveFieldError(name, msg) {
    const field = fieldByName(name);
    if (!field) return;
    const error = document.getElementById('error-' + name);
    const wrapper = field.closest('.field');
    if (msg) {
      field.setAttribute('aria-invalid', 'true');
      field.setAttribute('aria-describedby', 'error-' + name);
      if (wrapper) wrapper.classList.add('is-invalid');
      if (error) {
        error.textContent = msg;
        error.classList.add('show');
      }
    } else {
      clearFieldError(name);
    }
  }

  function escapeText(value) {
    return String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[char]));
  }

  function clearSelection() {
    selectedTime.value = '';
    selectedBox.hidden = true;
    selectedLabel.textContent = '';
    slotsContainer.querySelectorAll('.slot-button').forEach((button) => button.classList.remove('selected'));
  }

  function showSlotMessage(text) {
    slotsContainer.innerHTML = `<div class="slots-empty">${escapeText(text)}</div>`;
  }

  async function loadSlots(date, preserveSelection = false) {
    const keepTime = preserveSelection ? selectedTime.value : '';
    const requestId = ++slotRequestId;
    clearSelection();
    if (!date) {
      showSlotMessage('Select a visit date to view available time slots.');
      return;
    }
    showSlotMessage('Checking the museum schedule…');
    try {
      const response = await fetch(`api/availability.php?date=${encodeURIComponent(date)}`, { headers: { 'Accept': 'application/json' } });
      const data = await response.json();
      if (requestId !== slotRequestId) return;
      if (!response.ok || !data.success) throw new Error(data.message || 'Could not load availability.');
      currentSlots = data.slots || [];
      if (!data.is_open) {
        showSlotMessage(data.message || 'The museum is closed on this date.');
        return;
      }
      if (currentSlots.length === 0) {
        showSlotMessage(data.message || 'No available time slots for this date.');
        return;
      }
      slotsContainer.innerHTML = currentSlots.map((slot) => {
        const disabled = !slot.available;
        const status = disabled ? (slot.status === 'Booked' ? 'Booked' : 'Unavailable') : 'Available';
        return `<button type="button" class="slot-button ${disabled ? 'slot-disabled' : ''}" data-time="${escapeText(slot.start_time)}" data-label="${escapeText(slot.label)}" ${disabled ? 'disabled' : ''}><strong>${escapeText(slot.label)}</strong><small>${status}</small></button>`;
      }).join('');
      if (keepTime) {
        const kept = slotsContainer.querySelector(`.slot-button[data-time="${keepTime}"]:not(:disabled)`);
        if (kept) {
          kept.classList.add('selected');
          selectedTime.value = kept.dataset.time;
          selectedLabel.textContent = kept.dataset.label;
          selectedBox.hidden = false;
        }
      }
    } catch (error) {
      if (requestId === slotRequestId) showSlotMessage(error.message || 'Unable to retrieve available slots.');
    }
  }

  dateInput.addEventListener('change', () => loadSlots(dateInput.value));
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && dateInput.value) loadSlots(dateInput.value, true);
  });
  slotsContainer.addEventListener('click', (event) => {
    const button = event.target.closest('.slot-button:not(:disabled)');
    if (!button) return;
    clearSelection();
    button.classList.add('selected');
    selectedTime.value = button.dataset.time;
    selectedLabel.textContent = button.dataset.label;
    selectedBox.hidden = false;
    clearFieldError('start_time');
  });
  document.getElementById('clear-slot').addEventListener('click', clearSelection);

  form.addEventListener('input', (event) => {
    const name = event.target.name;
    if (!name) return;
    clearFieldError(name);
    const liveCheck = liveValidators[name];
    if (liveCheck) {
      const error = liveCheck(event.target.value.trim());
      if (error) setLiveFieldError(name, error);
    }
  });
  form.addEventListener('change', (event) => {
    const name = event.target.name;
    if (!name) return;
    clearFieldError(name);
    const liveCheck = liveValidators[name];
    if (liveCheck) {
      const error = liveCheck(event.target.value.trim());
      if (error) setLiveFieldError(name, error);
    }
  });
  if (errorList) {
    errorList.addEventListener('click', (event) => {
      const link = event.target.closest('[data-field]');
      if (link) focusField(link.dataset.field);
    });
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearAllErrors();

    const payload = Object.fromEntries(new FormData(form).entries());
    payload.visitor_count = Number(payload.visitor_count);
    payload.bus_count = Number(payload.bus_count || 0);

    const clientErrors = validateBooking(payload);
    if (clientErrors.length) {
      showErrors(clientErrors);
      return;
    }

    submitButton.disabled = true;
    submitButton.innerHTML = 'Submitting request… <span>◌</span>';
    try {
      const response = await fetch('api/bookings.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf, 'Accept': 'application/json' },
        body: JSON.stringify(payload),
      });

      let data = null;
      try { data = await response.json(); } catch (_) { data = null; }

      if (!data) {
        throw new Error('The server returned an unexpected response. Please try again.');
      }

      if (!response.ok || !data.success) {
        const serverErrors = data.errors && typeof data.errors === 'object'
          ? Object.entries(data.errors).map(([name, msg]) => ({ name, msg: String(msg) }))
          : [];
        if (serverErrors.length) {
          showErrors(serverErrors, 'Your booking could not be submitted. Please fix the items below.');
        } else {
          showErrors([{ name: '', msg: data.message || 'Could not submit your booking. Please try again.' }], 'Your booking could not be submitted.');
        }
        if (response.status === 409 && dateInput.value) await loadSlots(dateInput.value);
        return;
      }

      document.getElementById('success-reference').textContent = data.booking.reference_no;
      modal.hidden = false;
      document.body.classList.add('modal-open');
      form.reset();
      form.querySelector('[name="bus_count"]').value = '0';
      clearAllErrors();
      clearSelection();
      showSlotMessage('Select a visit date to view available time slots.');
      dateInput.min = localToday;
    } catch (error) {
      showErrors([{ name: '', msg: error.message || 'Something went wrong. Please try again.' }], 'Your booking could not be submitted.');
      if (dateInput.value) loadSlots(dateInput.value);
    } finally {
      submitButton.disabled = false;
      submitButton.innerHTML = 'Submit request <span aria-hidden="true">→</span>';
    }
  });

  const closeModal = () => { modal.hidden = true; document.body.classList.remove('modal-open'); };
  document.getElementById('close-modal').addEventListener('click', closeModal);
  document.getElementById('done-modal').addEventListener('click', closeModal);
  modal.addEventListener('click', (event) => { if (event.target === modal) closeModal(); });
  document.getElementById('copy-reference').addEventListener('click', async () => {
    const reference = document.getElementById('success-reference').textContent;
    try {
      await navigator.clipboard.writeText(reference);
      document.getElementById('copy-reference').textContent = 'Copied!';
    } catch (_) {
      document.getElementById('copy-reference').textContent = reference;
    }
  });

})();
