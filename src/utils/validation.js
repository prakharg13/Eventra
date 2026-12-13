const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^[+\d\s()-]{7,20}$/;
const UPI_REGEX = /^[\w.-]{2,}@[a-zA-Z]{2,}$/;

export function sanitizeText(value, maxLength = 500) {
  if (typeof value !== 'string') return '';
  // Strip control characters except newlines/tabs, then trim and bound length
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLength);
}

export function isValidEmail(email) {
  const normalized = sanitizeText(email, 254).toLowerCase();
  return EMAIL_REGEX.test(normalized);
}

export function validatePassword(password) {
  if (typeof password !== 'string') {
    return { valid: false, error: 'Password is required.' };
  }
  const trimmed = password.trim();
  if (trimmed.length < 6) {
    return { valid: false, error: 'Password must be at least 6 non-whitespace characters.' };
  }
  if (password.length > 128) {
    return { valid: false, error: 'Password must not exceed 128 characters.' };
  }
  return { valid: true };
}

export function isValidPhone(phone) {
  const clean = sanitizeText(phone, 24);
  const digits = clean.replace(/\D/g, '');
  return PHONE_REGEX.test(clean) && digits.length >= 7 && digits.length <= 15;
}

export function isValidUpiId(upiId) {
  return UPI_REGEX.test(sanitizeText(upiId, 100));
}

/**
 * Only permits explicit http: and https: URLs. Rejects javascript:, data:, file:, vbscript:, etc.
 */
export function sanitizeImageUrl(url) {
  const trimmed = sanitizeText(url, 2048);
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}
