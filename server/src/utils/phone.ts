/**
 * Validates and normalizes phone / WhatsApp numbers to international E.164 (`+<digits>`).
 * Handles leading `00` international exit codes, prevents invalid leading-zero local numbers,
 * and rejects local numbers lacking a country code instead of guessing.
 */
export function normalizePhoneNumber(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  // Allow optional leading + with digits, spaces, hyphens, or parentheses
  if (!/^[+\d\s\-()]+$/.test(trimmed)) {
    throw new Error('رقم الهاتف يحتوي على رموز غير صالحة');
  }

  let digits = trimmed.replace(/\D/g, '');
  if (!trimmed.startsWith('+') && digits.startsWith('00')) {
    digits = digits.slice(2);
  }

  if (digits.startsWith('0')) {
    throw new Error(
      'أدخل رقم الهاتف بالصيغة الدولية متضمناً كود الدولة بدون أصفار بادئة (مثال: +201012345678)',
    );
  }

  if (digits.length < 8 || digits.length > 15) {
    throw new Error(
      'رقم الهاتف يجب أن يتكون من 8 إلى 15 رقماً بعد كود الدولة',
    );
  }

  return `+${digits}`;
}

/**
 * Formats normalized phone into digits-only format required by https://wa.me/<digits>
 */
export function toWhatsAppDigits(phone: string): string {
  return phone.replace(/\D/g, '');
}

export function buildWhatsAppUrl(
  whatsappNumber: string,
  defaultMessage?: string,
): string | null {
  let digits = toWhatsAppDigits(whatsappNumber);
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  if (digits.length < 8 || digits.length > 15 || digits.startsWith('0')) {
    return null;
  }
  const base = `https://wa.me/${digits}`;
  if (defaultMessage && defaultMessage.trim().length > 0) {
    return `${base}?text=${encodeURIComponent(defaultMessage.trim())}`;
  }
  return base;
}
