import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import {
  CONSENT_MAX_AGE_MS, CONSENT_STORAGE_KEY, CONSENT_VERSION,
  clearPreferenceCookies, parseCookieConsent, readCookieConsent,
  readSidebarPreference, writeSidebarPreference,
} from "./cookie-consent";

const now = Date.UTC(2026, 0, 1);
const record = (preferences = true, savedAt = now) => ({ version: CONSENT_VERSION, preferences, savedAt });

afterEach(() => {
  Reflect.deleteProperty(globalThis, "window");
  Reflect.deleteProperty(globalThis, "document");
});

test("only explicit, current consent enables preference storage", () => {
  assert.deepEqual(parseCookieConsent(JSON.stringify(record()), now), record());
  assert.deepEqual(parseCookieConsent(JSON.stringify(record(false)), now), record(false));
  for (const raw of [null, "", "bad json", "null", "[]", "true", "{}",
    JSON.stringify({ ...record(), preferences: "true" }),
    JSON.stringify({ ...record(), version: 0 }),
    JSON.stringify({ ...record(), savedAt: "2026-01-01" }),
    JSON.stringify(record(true, now + 1)),
    JSON.stringify(record(true, now - CONSENT_MAX_AGE_MS)),
    JSON.stringify(record(false, now - CONSENT_MAX_AGE_MS)),
  ]) assert.equal(parseCookieConsent(raw, now), null, `must reject ${raw}`);
  assert.ok(parseCookieConsent(JSON.stringify(record(true, now - CONSENT_MAX_AGE_MS + 1)), now));
});

test("reads only the consent key and fails closed when browser storage is blocked", () => {
  const current = record(true, Date.now());
  Object.defineProperty(globalThis, "window", { configurable: true, value: {
    localStorage: { getItem: (key: string) => {
      assert.equal(key, CONSENT_STORAGE_KEY);
      return JSON.stringify(current);
    } },
  } });
  assert.deepEqual(readCookieConsent(), current);
  Object.defineProperty(globalThis, "window", { configurable: true, get() { throw new Error("Blocked"); } });
  assert.equal(readCookieConsent(), null);
});

test("withdrawal expires only the optional cookie, not the sign-in session", () => {
  let deletion = "";
  Object.defineProperty(globalThis, "document", { configurable: true, value: {
    set cookie(value: string) { deletion = value; },
  } });
  clearPreferenceCookies();
  assert.equal(deletion, "sidebar:state=; Path=/; Max-Age=0; SameSite=Lax");
  assert.ok(!deletion.includes("connect.sid"));
});

test("expired and invalid choices are removed instead of retained indefinitely", () => {
  for (const raw of ["invalid", JSON.stringify(record(true, Date.now() - CONSENT_MAX_AGE_MS))]) {
    let removed = false;
    Object.defineProperty(globalThis, "window", { configurable: true, value: {
      localStorage: {
        getItem: () => raw,
        removeItem: (key: string) => { assert.equal(key, CONSENT_STORAGE_KEY); removed = true; },
      },
    } });
    assert.equal(readCookieConsent(), null);
    assert.ok(removed);
  }
});

test("optional cookie reads and writes require opt-in and stop immediately after withdrawal", () => {
  let raw: string | null = null;
  let cookie = "sidebar:state=false";
  const writes: string[] = [];
  Object.defineProperty(globalThis, "window", { configurable: true, value: {
    location: { protocol: "https:" },
    localStorage: {
      getItem: () => raw,
      removeItem: () => { raw = null; },
    },
  } });
  Object.defineProperty(globalThis, "document", { configurable: true, value: {
    get cookie() { return cookie; },
    set cookie(value: string) { writes.push(value); cookie = value; },
  } });

  // Absent, rejected, malformed, or expired choices cannot access optional state.
  for (const choice of [null, "invalid", JSON.stringify(record(false, Date.now())),
    JSON.stringify(record(true, Date.now() - CONSENT_MAX_AGE_MS))]) {
    raw = choice;
    assert.equal(readSidebarPreference(true), true);
    writeSidebarPreference(false);
    assert.equal(writes.length, 0);
  }

  raw = JSON.stringify(record(true, Date.now()));
  assert.equal(readSidebarPreference(true), false);
  writeSidebarPreference(true);
  assert.equal(writes[0], "sidebar:state=true; Path=/; Max-Age=604800; SameSite=Lax; Secure");
  assert.equal(readSidebarPreference(false), true);

  raw = JSON.stringify(record(false, Date.now()));
  clearPreferenceCookies();
  const writeCount = writes.length;
  writeSidebarPreference(true);
  assert.equal(writes.length, writeCount);
  assert.equal(readSidebarPreference(true), true);
  assert.ok(writes.at(-1)?.includes("Max-Age=0"));
});

test("blocked storage cannot enable optional cookie writes", () => {
  Object.defineProperty(globalThis, "window", { configurable: true, get() { throw new Error("Blocked"); } });
  Object.defineProperty(globalThis, "document", { configurable: true, get() { throw new Error("Must not access cookies"); } });
  assert.equal(readSidebarPreference(false), false);
  assert.doesNotThrow(() => writeSidebarPreference(true));
});
