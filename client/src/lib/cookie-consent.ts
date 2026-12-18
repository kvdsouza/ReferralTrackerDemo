export const CONSENT_STORAGE_KEY = "referraltrack.cookie-consent";
export const CONSENT_MAX_AGE_MS = 180 * 24 * 60 * 60 * 1000;
export const CONSENT_VERSION = 1;
const SIDEBAR_COOKIE_NAME = "sidebar:state";
const SIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

export type CookieConsent = {
  version: typeof CONSENT_VERSION;
  preferences: boolean;
  savedAt: number;
};

// Unknown, outdated, malformed, or expired records must never enable storage.
export function parseCookieConsent(raw: string | null, now = Date.now()): CookieConsent | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    if (
      value?.version !== CONSENT_VERSION ||
      typeof value.preferences !== "boolean" ||
      typeof value.savedAt !== "number" ||
      !Number.isFinite(value.savedAt) ||
      value.savedAt > now ||
      now - value.savedAt >= CONSENT_MAX_AGE_MS
    ) return null;
    return { version: CONSENT_VERSION, preferences: value.preferences, savedAt: value.savedAt };
  } catch {
    return null;
  }
}

export function readCookieConsent(): CookieConsent | null {
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    const consent = parseCookieConsent(raw);
    if (raw && !consent) window.localStorage.removeItem(CONSENT_STORAGE_KEY);
    return consent;
  } catch {
    // Storage can be blocked in private browsing or by browser policy.
    return null;
  }
}

export function clearPreferenceCookies() {
  document.cookie = `${SIDEBAR_COOKIE_NAME}=; Path=/; Max-Age=0; SameSite=Lax`;
}

export function readSidebarPreference(defaultOpen: boolean): boolean {
  if (!readCookieConsent()?.preferences) return defaultOpen;
  const saved = document.cookie.split("; ")
    .find((cookie) => cookie.startsWith(`${SIDEBAR_COOKIE_NAME}=`))?.split("=")[1];
  return saved === "true" ? true : saved === "false" ? false : defaultOpen;
}

export function writeSidebarPreference(open: boolean) {
  // Check the persisted choice at every write, not only at component mount.
  if (!readCookieConsent()?.preferences) return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${SIDEBAR_COOKIE_NAME}=${open}; Path=/; Max-Age=${SIDEBAR_COOKIE_MAX_AGE}; SameSite=Lax${secure}`;
}
