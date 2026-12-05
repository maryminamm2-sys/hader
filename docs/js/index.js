document.addEventListener('DOMContentLoaded', () => {
  const { apiRequest, escapeHtml, formatDateArabic, showAlert, hideAlert } = window.HaderUtils;

  const loadingEl = document.getElementById('events-loading');
  const emptyEl = document.getElementById('events-empty');
  const gridEl = document.getElementById('events-grid');
  const alertEl = document.getElementById('events-alert');
  const countBadgeEl = document.getElementById('events-count-badge');

  function getStatusBadge(event) {
    if (event.remainingSpots <= 0) {
      return '<span class="badge badge-danger">مكتمل العدد</span>';
    }
    if (event.remainingSpots <= Math.max(3, Math.ceil(event.capacity * 0.15))) {
      return '<span class="badge badge-warning">الأماكن محدودة</span>';
    }
    return '<span class="badge badge-success">متاح للتسجيل</span>';
  }

  function renderEvents(events) {
    if (!events.length) {
      emptyEl.classList.remove('hidden');
      gridEl.classList.add('hidden');
      countBadgeEl.classList.add('hidden');
      return;
    }

    countBadgeEl.textContent = `${events.length} فعاليات متاحة`;
    countBadgeEl.classList.remove('hidden');

    gridEl.innerHTML = events
      .map((event) => {
        const registered = Number(event.registeredCount || 0);
        const capacity = Number(event.capacity || 1);
        const remaining = Number(event.remainingSpots ?? Math.max(0, capacity - registered));
        const fillPercent = Math.min(100, Math.round((registered / capacity) * 100));
        const isFull = remaining <= 0;

        return `
          <article class="card event-card">
            <div class="card-top">
              ${getStatusBadge(event)}
              <span class="badge badge-muted">السعة: ${capacity}</span>
            </div>

            <h3 class="event-title">${escapeHtml(event.title)}</h3>
            <p class="event-desc-preview">${escapeHtml(event.description)}</p>

            <ul class="meta-list">
              <li class="meta-item">
                <span class="meta-icon" aria-hidden="true">📅</span>
                <span>${escapeHtml(formatDateArabic(event.date))}</span>
              </li>
              <li class="meta-item">
                <span class="meta-icon" aria-hidden="true">📍</span>
                <span>${escapeHtml(event.location)}</span>
              </li>
            </ul>

            <div class="capacity-box">
              <div class="capacity-row">
                <span>الأماكن المتبقية: ${remaining}</span>
                <span>${fillPercent}% محجوز</span>
              </div>
              <div class="progress-track">
                <div class="progress-fill ${isFull ? 'full' : ''}" style="width: ${fillPercent}%"></div>
              </div>

              <a href="public/event.html?id=${encodeURIComponent(event._id)}" class="btn ${isFull ? 'btn-outline' : 'btn-primary'} btn-block">
                ${isFull ? 'عرض التفاصيل' : 'عرض التفاصيل والتسجيل'}
              </a>
            </div>
          </article>
        `;
      })
      .join('');

    emptyEl.classList.add('hidden');
    gridEl.classList.remove('hidden');
  }

  async function loadUpcomingEvents() {
    hideAlert(alertEl);
    loadingEl.classList.remove('hidden');
    gridEl.classList.add('hidden');
    emptyEl.classList.add('hidden');

    try {
      const data = await apiRequest('/api/events');
      renderEvents(data.events || []);
    } catch (error) {
      showAlert(alertEl, error.message || 'تعذر تحميل الفعاليات القادمة.', 'error');
    } finally {
      loadingEl.classList.add('hidden');
    }
  }

  loadUpcomingEvents();
});
