document.addEventListener('DOMContentLoaded', async () => {
  const {
    apiRequest,
    escapeHtml,
    formatDateArabic,
    toLocalDateTimeInput,
    showAlert,
    hideAlert,
  } = window.HaderUtils;

  const authLoadingEl = document.getElementById('admin-auth-loading');
  const adminContentEl = document.getElementById('admin-content');
  const logoutBtn = document.getElementById('logout-btn');
  const globalAlertEl = document.getElementById('global-alert');

  const kpiTotalEventsEl = document.getElementById('kpi-total-events');
  const kpiUpcomingEventsEl = document.getElementById('kpi-upcoming-events');
  const kpiTotalRegEl = document.getElementById('kpi-total-registrations');

  const formTitleEl = document.getElementById('event-form-title');
  const formHintEl = document.getElementById('event-form-hint');
  const formAlertEl = document.getElementById('form-alert');
  const eventFormEl = document.getElementById('event-form');
  const editingIdInput = document.getElementById('editing-event-id');
  const titleInput = document.getElementById('ev-title');
  const dateInput = document.getElementById('ev-date');
  const locationInput = document.getElementById('ev-location');
  const capacityInput = document.getElementById('ev-capacity');
  const descriptionInput = document.getElementById('ev-description');
  const saveEventBtn = document.getElementById('save-event-btn');
  const cancelEditBtn = document.getElementById('cancel-edit-btn');

  const emptyEventsEl = document.getElementById('events-empty-admin');
  const eventsTableWrapEl = document.getElementById('events-table-wrap');
  const eventsTbodyEl = document.getElementById('admin-events-tbody');

  const regPanelEl = document.getElementById('registrations-panel');
  const regTitleEl = document.getElementById('registrations-title');
  const regSubtitleEl = document.getElementById('registrations-subtitle');
  const regEmptyEl = document.getElementById('registrations-empty');
  const regTableWrapEl = document.getElementById('registrations-table-wrap');
  const regTbodyEl = document.getElementById('registrations-tbody');
  const closeRegBtn = document.getElementById('close-registrations-btn');

  let eventsCache = [];

  function handleAuthError(error) {
    if (error && error.status === 401) {
      window.location.href = '/admin-login.html';
      return true;
    }
    return false;
  }

  function resetFormToCreate() {
    editingIdInput.value = '';
    eventFormEl.reset();
    formTitleEl.textContent = 'إضافة فعالية جديدة';
    formHintEl.textContent = 'أدخل تفاصيل الفعالية لنشرها على المنصة';
    saveEventBtn.textContent = 'حفظ الفعالية';
    cancelEditBtn.classList.add('hidden');
    hideAlert(formAlertEl);
  }

  function startEditEvent(event) {
    editingIdInput.value = event._id;
    titleInput.value = event.title;
    dateInput.value = toLocalDateTimeInput(event.date);
    locationInput.value = event.location;
    capacityInput.value = event.capacity;
    descriptionInput.value = event.description;

    formTitleEl.textContent = 'تعديل الفعالية';
    formHintEl.textContent = `أنت تقوم الآن بتعديل: ${event.title}`;
    saveEventBtn.textContent = 'حفظ التعديلات';
    cancelEditBtn.classList.remove('hidden');
    hideAlert(formAlertEl);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderStatusBadge(event) {
    if (event.isExpired) {
      return '<span class="badge badge-muted">منتهية</span>';
    }
    if (event.remainingSpots <= 0) {
      return '<span class="badge badge-danger">مكتملة</span>';
    }
    return '<span class="badge badge-success">قادمة</span>';
  }

  function renderEventsTable(events) {
    eventsCache = events;

    const upcomingCount = events.filter((ev) => !ev.isExpired).length;
    const totalRegistrations = events.reduce((sum, ev) => sum + Number(ev.registeredCount || 0), 0);

    kpiTotalEventsEl.textContent = String(events.length);
    kpiUpcomingEventsEl.textContent = String(upcomingCount);
    kpiTotalRegEl.textContent = String(totalRegistrations);

    if (!events.length) {
      emptyEventsEl.classList.remove('hidden');
      eventsTableWrapEl.classList.add('hidden');
      return;
    }

    eventsTbodyEl.innerHTML = events
      .map((event) => {
        const regCount = Number(event.registeredCount || 0);
        return `
          <tr>
            <td>
              <strong>${escapeHtml(event.title)}</strong>
            </td>
            <td>
              <div>${escapeHtml(formatDateArabic(event.date))}</div>
              <small style="color: var(--text-muted);">${escapeHtml(event.location)}</small>
            </td>
            <td>${renderStatusBadge(event)}</td>
            <td><strong>${regCount}</strong> / ${event.capacity}</td>
            <td>
              <div class="table-actions">
                <button type="button" class="btn btn-outline btn-sm" data-action="registrations" data-id="${escapeHtml(event._id)}">
                  المسجلون (${regCount})
                </button>
                <button type="button" class="btn btn-outline btn-sm" data-action="edit" data-id="${escapeHtml(event._id)}">
                  تعديل
                </button>
                <button type="button" class="btn btn-danger btn-sm" data-action="delete" data-id="${escapeHtml(event._id)}">
                  حذف
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');

    emptyEventsEl.classList.add('hidden');
    eventsTableWrapEl.classList.remove('hidden');
  }

  async function loadEvents() {
    try {
      const data = await apiRequest('/api/admin/events');
      renderEventsTable(data.events || []);
    } catch (error) {
      if (!handleAuthError(error)) {
        showAlert(globalAlertEl, error.message || 'تعذر تحميل الفعاليات.', 'error');
      }
    }
  }

  async function showRegistrations(eventId) {
    hideAlert(globalAlertEl);
    try {
      const data = await apiRequest(`/api/admin/events/${encodeURIComponent(eventId)}/registrations`);
      const { event, registrations } = data;

      regTitleEl.textContent = `المسجلون في: ${event.title}`;
      regSubtitleEl.textContent = `إجمالي المسجلين: ${registrations.length} من أصل ${event.capacity}`;

      if (!registrations.length) {
        regEmptyEl.classList.remove('hidden');
        regTableWrapEl.classList.add('hidden');
      } else {
        regTbodyEl.innerHTML = registrations
          .map(
            (reg) => `
              <tr>
                <td><strong>${escapeHtml(reg.name)}</strong></td>
                <td dir="ltr">${escapeHtml(reg.email)}</td>
                <td dir="ltr">${escapeHtml(reg.phone)}</td>
                <td><span class="badge badge-muted" dir="ltr">${escapeHtml(reg.code)}</span></td>
                <td>${escapeHtml(formatDateArabic(reg.createdAt))}</td>
              </tr>
            `
          )
          .join('');
        regEmptyEl.classList.add('hidden');
        regTableWrapEl.classList.remove('hidden');
      }

      regPanelEl.classList.remove('hidden');
      regPanelEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (error) {
      if (!handleAuthError(error)) {
        showAlert(globalAlertEl, error.message || 'تعذر تحميل قائمة المسجلين.', 'error');
      }
    }
  }

  async function deleteEvent(event) {
    const confirmed = window.confirm(
      `هل أنت متأكد من حذف فعالية "${event.title}"؟ سيتم حذف جميع التسجيلات المرتبطة بها.`
    );
    if (!confirmed) return;

    hideAlert(globalAlertEl);
    try {
      const data = await apiRequest(`/api/admin/events/${encodeURIComponent(event._id)}`, {
        method: 'DELETE',
      });
      showAlert(globalAlertEl, data.message || 'تم حذف الفعالية بنجاح.', 'success');

      if (editingIdInput.value === event._id) {
        resetFormToCreate();
      }
      regPanelEl.classList.add('hidden');
      await loadEvents();
    } catch (error) {
      if (!handleAuthError(error)) {
        showAlert(globalAlertEl, error.message || 'تعذر حذف الفعالية.', 'error');
      }
    }
  }

  // Verify admin session first
  try {
    await apiRequest('/api/admin/me');
    authLoadingEl.classList.add('hidden');
    adminContentEl.classList.remove('hidden');
    await loadEvents();
  } catch {
    window.location.href = '/admin-login.html';
    return;
  }

  cancelEditBtn.addEventListener('click', resetFormToCreate);
  closeRegBtn.addEventListener('click', () => regPanelEl.classList.add('hidden'));

  logoutBtn.addEventListener('click', async () => {
    try {
      await apiRequest('/api/admin/logout', { method: 'POST' });
    } finally {
      window.location.href = '/admin-login.html';
    }
  });

  eventsTbodyEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;

    const { action, id } = btn.dataset;
    const event = eventsCache.find((item) => item._id === id);
    if (!event) return;

    if (action === 'edit') {
      startEditEvent(event);
    } else if (action === 'delete') {
      deleteEvent(event);
    } else if (action === 'registrations') {
      showRegistrations(event._id);
    }
  });

  eventFormEl.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlert(formAlertEl);
    hideAlert(globalAlertEl);

    const payload = {
      title: titleInput.value.trim(),
      date: dateInput.value ? new Date(dateInput.value).toISOString() : '',
      location: locationInput.value.trim(),
      capacity: Number(capacityInput.value),
      description: descriptionInput.value.trim(),
    };

    if (payload.title.length < 3) {
      showAlert(formAlertEl, 'عنوان الفعالية يجب أن يكون 3 أحرف على الأقل.', 'error');
      return;
    }
    if (!dateInput.value) {
      showAlert(formAlertEl, 'يرجى تحديد تاريخ ووقت الفعالية.', 'error');
      return;
    }
    if (payload.location.length < 2) {
      showAlert(formAlertEl, 'يرجى إدخال مكان الفعالية.', 'error');
      return;
    }
    if (!Number.isInteger(payload.capacity) || payload.capacity < 1) {
      showAlert(formAlertEl, 'السعة يجب أن تكون رقماً صحيحاً يبدأ من 1.', 'error');
      return;
    }
    if (payload.description.length < 10) {
      showAlert(formAlertEl, 'وصف الفعالية يجب أن يكون 10 أحرف على الأقل.', 'error');
      return;
    }

    const editingId = editingIdInput.value;
    const url = editingId
      ? `/api/admin/events/${encodeURIComponent(editingId)}`
      : '/api/admin/events';
    const method = editingId ? 'PUT' : 'POST';

    saveEventBtn.disabled = true;
    saveEventBtn.textContent = 'جاري الحفظ...';

    try {
      const data = await apiRequest(url, {
        method,
        body: JSON.stringify(payload),
      });
      resetFormToCreate();
      showAlert(globalAlertEl, data.message || 'تم حفظ الفعالية بنجاح.', 'success');
      await loadEvents();
    } catch (error) {
      if (!handleAuthError(error)) {
        showAlert(formAlertEl, error.message || 'تعذر حفظ الفعالية.', 'error');
      }
    } finally {
      saveEventBtn.disabled = false;
      saveEventBtn.textContent = editingIdInput.value ? 'حفظ التعديلات' : 'حفظ الفعالية';
    }
  });
});
