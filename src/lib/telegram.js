/**
 * Telegram contact helpers.
 *
 * The ad form accepts either a username ("@name", "t.me/name") or a phone
 * number. Telegram's public links use the same `t.me/` base for both: a
 * username goes straight after the slash, a phone number is written in
 * international form with a leading `+`.
 *
 * Deliberately dependency-free so the backend rule tests can import this file
 * directly and check that the client builds the same links the stored values
 * describe.
 */

/** Strip the decoration users paste around a Telegram handle. */
export function normalizeTelegram(value) {
  return String(value || "")
    .trim()
    .replace(/^https?:\/\/(?:www\.)?(?:t\.me|telegram\.me)\//i, "")
    .replace(/^@/, "")
    .replace(/\/+$/, "");
}

/** A Telegram username (5–32 letters, digits or underscores). */
export function isTelegramUsername(value) {
  return /^[A-Za-z0-9_]{5,32}$/.test(normalizeTelegram(value));
}

/**
 * Client mirror of the backend's optional-field rule. Empty is valid; a filled
 * value must be either a real username or an Indian 10-digit mobile.
 */
export function isValidTelegram(value) {
  const bare = normalizeTelegram(value);
  if (!bare) return true;
  const compact = bare.replace(/[\s()+.-]/g, "");
  if (/^\d+$/.test(compact)) {
    // Mirror the backend: 10-digit mobile, with or without a country code.
    const mobile = compact.length > 10 ? compact.slice(-10) : compact;
    return /^[6-9]\d{9}$/.test(mobile);
  }
  return isTelegramUsername(bare);
}

/**
 * Build the public t.me link for an ad's Telegram contact.
 *
 * Returns null for an empty value so the UI can omit the button entirely —
 * Telegram is optional, unlike the mandatory call and WhatsApp numbers.
 */
export function telegramHref(value, text) {
  const bare = normalizeTelegram(value);
  if (!bare) return null;

  const compact = bare.replace(/[\s()+.-]/g, "");
  const target = /^\d+$/.test(compact) ? `+${compact}` : bare;
  const base = `https://t.me/${target}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}
