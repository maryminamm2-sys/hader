document.addEventListener('DOMContentLoaded', async () => {
  const { apiRequest, showAlert, hideAlert } = window.HaderUtils;

  const formEl = document.getElementById('login-form');
  const passwordInput = document.getElementById('admin-password');
  const toggleBtn = document.getElementById('toggle-password-btn');
  const submitBtn = document.getElementById('login-submit-btn');
  const errorEl = document.getElementById('login-error');

  // Redirect automatically if admin session is already active
  try {
    await apiRequest('/api/admin/me');
    window.location.href = '/admin.html';
    return;
  } catch {
    // Not logged in yet; keep showing login form
  }

  toggleBtn.addEventListener('click', () => {
    const isPassword = passwordInput.type === 'password';
    passwordInput.type = isPassword ? 'text' : 'password';
    toggleBtn.textContent = isPassword ? 'إخفاء' : 'إظهار';
  });

  formEl.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlert(errorEl);

    const password = passwordInput.value;
    if (!password) {
      showAlert(errorEl, 'يرجى إدخال كلمة المرور.', 'error');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'جاري التحقق...';

    try {
      await apiRequest('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ password }),
      });
      window.location.href = '/admin.html';
    } catch (error) {
      showAlert(errorEl, error.message || 'فشل تسجيل الدخول.', 'error');
      submitBtn.disabled = false;
      submitBtn.textContent = 'دخول إلى لوحة التحكم';
    }
  });
});
