import { digitsOnly } from "@/lib/slug";

/**
 * Phone-number helpers for contact links.
 *
 * Ads store a bare 10-digit mobile ("9876543210") — the ad form enforces it and
 * the legacy React app stored the same. That is fine for display, but a tel:
 * link of "+9876543210" is not a call to that number: without the country code
 * the dialer reads the leading digits as some other country's code and the call
 * fails or routes abroad. wa.me links have the same requirement — WhatsApp
 * resolves nothing without the full international number.
 */

/** Default dialing code for this directory — every number on it is Indian. */
const DIALING_CODE = "91";

/**
 * Normalise a stored number to full international digits (E.164 minus the +).
 *
 * Idempotent, so it is safe on numbers that already carry the code:
 *
 *   "9876543210"     -> "919876543210"  (local 10-digit mobile)
 *   "09876543210"    -> "919876543210"  (local with trunk "0")
 *   "919876543210"   -> "919876543210"  (already international)
 *   "+91 98765 43210" -> "919876543210" (formatted — digitsOnly strips it)
 *
 * Length is checked before treating "91" as a country code because a local
 * number can legitimately start with 91 (mobiles start 6–9); only a 12-digit
 * string starting with 91 is "code + 10-digit mobile".
 */
export function withDialingCode(value) {
  let digits = digitsOnly(value);
  if (!digits) return "";
  // Drop a trunk "0" or international "00" prefix so it is not dialled twice.
  digits = digits.replace(/^0+/, "");
  if (digits.length === 12 && digits.startsWith(DIALING_CODE)) return digits;
  return DIALING_CODE + digits;
}
