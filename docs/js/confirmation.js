document.addEventListener('DOMContentLoaded', () => {
  const { escapeHtml, formatDateArabic } = window.HaderUtils;

  const confirmCardEl = document.getElementById('confirm-card');
  const missingCardEl = document.getElementById('confirm-missing');
  const codeEl = document.getElementById('registration-code');
  const copyBtn = document.getElementById('copy-code-btn');
  const summaryEl = document.getElementById('registration-summary');
  const backEventBtn = document.getElementById('back-to-event-btn');

  const params = new URLSearchParams(window.location.search);
  const urlCode = params.get('code');

  let stored = null;
  try {
    const raw = sessionStorage.getItem('hader_last_registration');
    if (raw) stored = JSON.parse(raw);
  } catch {
    stored = null;
  }

  const finalCode = urlCode || (stored && stored.code) || '';
  if (!finalCode) {
    missingCardEl.classList.remove('hidden');
    return;
  }

  codeEl.textContent = finalCode;
  confirmCardEl.classList.remove('hidden');

  if (stored && stored.code === finalCode) {
    const eventInfo = stored.event || {};
    summaryEl.innerHTML = `
      <div><strong>الاسم:</strong> ${escapeHtml(stored.name)}</div>
      <div><strong>البريد الإلكتروني:</strong> <span dir="ltr">${escapeHtml(stored.email)}</span></div>
      <div><strong>الفعالية:</strong> ${escapeHtml(eventInfo.title || '')}</div>
      <div><strong>الموعد:</strong> ${escapeHtml(formatDateArabic(eventInfo.date))}</div>
      <div><strong>المكان:</strong> ${escapeHtml(eventInfo.location || '')}</div>
    `;
    summaryEl.classList.remove('hidden');

    if (eventInfo.id) {
      backEventBtn.href = `/event.html?id=${encodeURIComponent(eventInfo.id)}`;
      backEventBtn.classList.remove('hidden');
    }
  }

  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(finalCode);
      copyBtn.textContent = 'تم نسخ الكود ✓';
      setTimeout(() => {
        copyBtn.textContent = 'نسخ الكود';
      }, 2000);
    } catch {
      copyBtn.textContent = 'انسخ الكود يدوياً';
    }
  });
});
