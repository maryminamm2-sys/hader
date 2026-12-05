document.addEventListener('DOMContentLoaded', () => {
  const { apiRequest, formatDateArabic, showAlert, hideAlert } = window.HaderUtils;

  const loadingEl = document.getElementById('page-loading');
  const pageErrorEl = document.getElementById('page-error');
  const pageErrorMsgEl = document.getElementById('page-error-msg');
  const layoutEl = document.getElementById('event-layout');

  const statusBadgeEl = document.getElementById('event-status-badge');
  const titleEl = document.getElementById('event-title');
  const dateEl = document.getElementById('event-date');
  const locationEl = document.getElementById('event-location');
  const capacityEl = document.getElementById('stat-capacity');
  const registeredEl = document.getElementById('stat-registered');
  const remainingEl = document.getElementById('stat-remaining');
  const descriptionEl = document.getElementById('event-description');

  const closedAlertEl = document.getElementById('register-closed-alert');
  const errorAlertEl = document.getElementById('register-error-alert');
  const formEl = document.getElementById('register-form');
  const submitBtn = document.getElementById('register-submit-btn');

  function getEventId() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('id')) return params.get('id');

    const match = window.location.pathname.match(/\/events\/([^/]+)$/);
    return match ? decodeURIComponent(match[1]) : '';
  }

  const eventId = getEventId();

  function setFormDisabled(disabled, message = '') {
    const inputs = formEl.querySelectorAll('input, button');
    inputs.forEach((el) => {
      el.disabled = disabled;
    });

    if (message) {
      showAlert(closedAlertEl, message, 'warning');
    } else {
      hideAlert(closedAlertEl);
    }
  }

  function renderEvent(event) {
    document.title = `${event.title} | حاضر – Hader`;
    titleEl.textContent = event.title;
    dateEl.textContent = formatDateArabic(event.date);
    locationEl.textContent = event.location;
    capacityEl.textContent = String(event.capacity);
    registeredEl.textContent = String(event.registeredCount || 0);
    remainingEl.textContent = String(event.remainingSpots);
    descriptionEl.textContent = event.description;

    if (event.isExpired) {
      statusBadgeEl.className = 'badge badge-muted';
      statusBadgeEl.textContent = 'فعالية منتهية';
      setFormDisabled(true, 'انتهى موعد هذه الفعالية، ولم يعد التسجيل متاحاً.');
    } else if (event.remainingSpots <= 0) {
      statusBadgeEl.className = 'badge badge-danger';
      statusBadgeEl.textContent = 'مكتمل العدد';
      setFormDisabled(true, 'اكتملت السعة الاستيعابية لهذه الفعالية.');
    } else {
      statusBadgeEl.className = 'badge badge-success';
      statusBadgeEl.textContent = 'متاح للتسجيل';
      setFormDisabled(false);
    }

    layoutEl.classList.remove('hidden');
  }

  function validateClientInput(name, email, phone) {
    if (name.length < 2) {
      return 'يرجى إدخال الاسم الكامل (حرفان على الأقل).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return 'يرجى إدخال بريد إلكتروني صحيح.';
    }
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) {
      return 'يرجى إدخال رقم هاتف صحيح (من 7 إلى 15 رقماً).';
    }
    return '';
  }

  async function loadEvent() {
    if (!eventId) {
      loadingEl.classList.add('hidden');
      pageErrorMsgEl.textContent = 'لم يتم تحديد فعالية صالحة.';
      pageErrorEl.classList.remove('hidden');
      return;
    }

    try {
      const demoEvent = typeof MOCK_EVENTS !== 'undefined' ? MOCK_EVENTS.find((e) => e._id === eventId) : null;
      if (demoEvent) { renderEvent(demoEvent); return; }
      const data = await apiRequest(`/api/events/${encodeURIComponent(eventId)}`);
      renderEvent(data.event);
    } catch (error) {
      pageErrorMsgEl.textContent = error.message || 'تعذر تحميل تفاصيل الفعالية.';
      pageErrorEl.classList.remove('hidden');
    } finally {
      loadingEl.classList.add('hidden');
    }
  }

  formEl.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlert(errorAlertEl);

    const name = document.getElementById('reg-name').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const phone = document.getElementById('reg-phone').value.trim();

    const validationError = validateClientInput(name, email, phone);
    if (validationError) {
      showAlert(errorAlertEl, validationError, 'error');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'جاري تأكيد التسجيل...';

    try {
      const data = await apiRequest(`/api/events/${encodeURIComponent(eventId)}/register`, {
        method: 'POST',
        body: JSON.stringify({ name, email, phone }),
      });

      const registration = data.registration;
      sessionStorage.setItem('hader_last_registration', JSON.stringify(registration));
      window.location.href = `/confirmation.html?code=${encodeURIComponent(registration.code)}`;
    } catch (error) {
      showAlert(errorAlertEl, error.message || 'تعذر إتمام التسجيل.', 'error');
      submitBtn.disabled = false;
      submitBtn.textContent = 'تأكيد التسجيل الآن';
    }
  });

  loadEvent();
});
