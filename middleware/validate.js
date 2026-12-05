const mongoose = require('mongoose');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_ALLOWED_REGEX = /^[+\d\s\-()]+$/;

function isValidObjectId(id) {
  return typeof id === 'string' && mongoose.Types.ObjectId.isValid(id);
}

/**
 * Validates and sanitizes registration form input on the server.
 */
function validateRegistrationInput(body) {
  const payload = body && typeof body === 'object' ? body : {};
  const name = typeof payload.name === 'string' ? payload.name.trim() : '';
  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  const phone = typeof payload.phone === 'string' ? payload.phone.trim() : '';

  if (!name || name.length < 2 || name.length > 120) {
    return { error: 'يرجى إدخال الاسم الكامل (من حرفين إلى 120 حرفاً).' };
  }

  if (!email || email.length > 160 || !EMAIL_REGEX.test(email)) {
    return { error: 'يرجى إدخال بريد إلكتروني صحيح.' };
  }

  const digitsOnly = phone.replace(/\D/g, '');
  if (
    !phone ||
    phone.length > 30 ||
    !PHONE_ALLOWED_REGEX.test(phone) ||
    digitsOnly.length < 7 ||
    digitsOnly.length > 15
  ) {
    return { error: 'يرجى إدخال رقم هاتف صحيح (من 7 إلى 15 رقماً).' };
  }

  return { data: { name, email, phone } };
}

/**
 * Validates and sanitizes event creation/update input on the server.
 */
function validateEventInput(body) {
  const payload = body && typeof body === 'object' ? body : {};
  const title = typeof payload.title === 'string' ? payload.title.trim() : '';
  const description = typeof payload.description === 'string' ? payload.description.trim() : '';
  const location = typeof payload.location === 'string' ? payload.location.trim() : '';
  const rawDate = payload.date;
  const capacityNum = Number(payload.capacity);

  if (!title || title.length < 3 || title.length > 150) {
    return { error: 'عنوان الفعالية يجب أن يكون بين 3 و 150 حرفاً.' };
  }

  if (!description || description.length < 10 || description.length > 3000) {
    return { error: 'وصف الفعالية يجب أن يكون بين 10 و 3000 حرف.' };
  }

  const parsedDate = new Date(rawDate);
  if (!rawDate || Number.isNaN(parsedDate.getTime())) {
    return { error: 'يرجى إدخال تاريخ ووقت صحيحين للفعالية.' };
  }

  if (!location || location.length < 2 || location.length > 200) {
    return { error: 'مكان الفعالية يجب أن يكون بين حرفين و 200 حرف.' };
  }

  if (!Number.isInteger(capacityNum) || capacityNum < 1 || capacityNum > 100000) {
    return { error: 'السعة يجب أن تكون رقماً صحيحاً بين 1 و 100000.' };
  }

  return {
    data: {
      title,
      description,
      date: parsedDate,
      location,
      capacity: capacityNum,
    },
  };
}

module.exports = {
  isValidObjectId,
  validateRegistrationInput,
  validateEventInput,
};
