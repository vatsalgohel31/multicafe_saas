const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(email) {
  return EMAIL_REGEX.test(String(email || '').trim());
}

export function extractPhoneDigits(phone) {
  return String(phone || '').replace(/\D/g, '');
}

export function isValidPhone(phone) {
  const digits = extractPhoneDigits(phone);
  return digits.length >= 10 && digits.length <= 15;
}

export function isValidItemCode(code) {
  return /^[A-Za-z0-9-]{2,20}$/.test(String(code || '').trim());
}

export function validateTextField(value, label, { min = 2, max = 120, required = true } = {}) {
  const trimmed = String(value || '').trim();
  if (!trimmed) {
    return required ? `${label} is required.` : null;
  }
  if (trimmed.length < min) {
    return `${label} must be at least ${min} characters.`;
  }
  if (trimmed.length > max) {
    return `${label} must be under ${max} characters.`;
  }
  return null;
}

export function validatePasswordField(password, { required = true, min = 6 } = {}) {
  const trimmed = String(password || '').trim();
  if (!trimmed) {
    return required ? 'Password is required.' : null;
  }
  if (trimmed.length < min) {
    return `Password must be at least ${min} characters.`;
  }
  return null;
}

export function validatePriceField(price, { min = 10, max = 50000 } = {}) {
  const num = Number(price);
  if (Number.isNaN(num) || !Number.isFinite(num)) {
    return 'Please enter a valid price in ₹.';
  }
  if (num < min || num > max) {
    return `Price must be between ₹${min} and ₹${max}.`;
  }
  return null;
}

export function validateTodayOrFutureDate(dateStr) {
  const clean = String(dateStr || '').trim();
  if (!clean) return 'Please select a reservation date.';
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  if (clean < today) {
    return 'Reservation date cannot be in the past.';
  }
  return null;
}
