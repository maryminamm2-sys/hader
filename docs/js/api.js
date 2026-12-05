/**
 * Shared frontend helpers for API calls, date formatting, and XSS-safe rendering.
 */
window.HaderUtils = (() => {
  async function apiRequest(url, options = {}) {
    const config = {
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    };

    const response = await fetch(url, config);
    let data = {};
    try {
      data = await response.json();
    } catch {
      data = {};
    }

    if (!response.ok) {
      const error = new Error(data.error || 'حدث خطأ أثناء الاتصال بالخادم.');
      error.status = response.status;
      error.data = data;
      throw error;
    }

    return data;
  }

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDateArabic(dateInput) {
    const date = new Date(dateInput);
    if (Number.isNaN(date.getTime())) return 'تاريخ غير محدد';

    return new Intl.DateTimeFormat('ar-EG', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  }

  function toLocalDateTimeInput(dateInput) {
    const date = new Date(dateInput);
    if (Number.isNaN(date.getTime())) return '';
    const offsetMs = date.getTimezoneOffset() * 60000;
    return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
  }

  function showAlert(element, message, type = 'error') {
    if (!element) return;
    element.className = `alert alert-${type}`;
    element.textContent = message;
    element.classList.remove('hidden');
  }

  function hideAlert(element) {
    if (!element) return;
    element.classList.add('hidden');
    element.textContent = '';
  }

  return {
    apiRequest,
    escapeHtml,
    formatDateArabic,
    toLocalDateTimeInput,
    showAlert,
    hideAlert,
  };
})();
