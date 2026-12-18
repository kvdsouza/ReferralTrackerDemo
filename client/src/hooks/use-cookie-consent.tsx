import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  CONSENT_MAX_AGE_MS,
  CONSENT_STORAGE_KEY,
  CONSENT_VERSION,
  clearPreferenceCookies,
  parseCookieConsent,
  readCookieConsent,
  type CookieConsent,
} from "@/lib/cookie-consent";

type ConsentContext = {
  consent: CookieConsent | null;
  saveConsent: (preferences: boolean) => void;
  storageNotice: string;
};

const CookieConsentContext = createContext<ConsentContext | null>(null);

export function CookieConsentProvider({ children }: { children: ReactNode }) {
  const [consent, setConsent] = useState(readCookieConsent);
  const [storageNotice, setStorageNotice] = useState("");

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === CONSENT_STORAGE_KEY || event.key === null) {
        setConsent(parseCookieConsent(event.newValue));
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!consent?.preferences) clearPreferenceCookies();
    if (!consent) return;
    // A 180-day setTimeout overflows browsers' 32-bit timer limit.
    const checkExpiry = () => {
      if (Date.now() - consent.savedAt >= CONSENT_MAX_AGE_MS) {
        clearPreferenceCookies();
        try {
          window.localStorage.removeItem(CONSENT_STORAGE_KEY);
        } catch {
          // Even if storage becomes unavailable, revoke this page's permission.
        }
        setConsent(null);
      }
    };
    checkExpiry();
    const interval = window.setInterval(checkExpiry, 60_000);
    window.addEventListener("focus", checkExpiry);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", checkExpiry);
    };
  }, [consent]);

  function saveConsent(preferences: boolean) {
    const next: CookieConsent = { version: CONSENT_VERSION, preferences, savedAt: Date.now() };
    if (!preferences) clearPreferenceCookies();
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(next));
      setStorageNotice("Cookie choices saved. You can change them in Cookie settings.");
    } catch {
      setStorageNotice("Your browser blocked saving cookie choices. This choice applies to this page visit only.");
    }
    setConsent(next);
  }

  return (
    <CookieConsentContext.Provider value={{ consent, saveConsent, storageNotice }}>
      {children}
    </CookieConsentContext.Provider>
  );
}

export function useCookieConsent() {
  const context = useContext(CookieConsentContext);
  if (!context) throw new Error("useCookieConsent must be used within CookieConsentProvider");
  return context;
}
