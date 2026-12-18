# ReferralTrack demo

A React/Express referral dashboard for home performance contractors and homeowners.

## Run locally

Use Node.js 20 and a disposable **Neon Postgres** database. The server uses Neon's
WebSocket driver; a plain local Postgres URL alone is not sufficient.

```sh
npm install
export DATABASE_URL='your-development-neon-connection-string'
export SESSION_SECRET='your-long-random-development-secret'
npm run db:push
npm run dev
```

Open http://localhost:5000. Register a dedicated demo account on the Register tab.
Do not point `db:push` at a production database. No git hooks are configured.

```sh
npm test        # consent validation, expiry, blocked storage, cookie withdrawal
npm run build   # production client and server
npm run check   # TypeScript (existing referral-model errors remain)
```

## Cookie choices

Every route offers **Accept all**, **Reject optional**, and **Customise** without
requiring sign-in. Optional storage defaults to off. Closing the preference dialog
does not count as consent. **Cookie settings** in the footer can change or withdraw
permission at any time; sign-in remains available after rejection.

| Storage | Purpose | Duration | Consent |
| --- | --- | --- | --- |
| `connect.sid` cookie | First-party authenticated session | Browser session | Strictly necessary |
| `referraltrack.cookie-consent` local storage | Versioned choice, boolean preference permission, save timestamp (no identifier) | 180 days | Strictly necessary |
| `sidebar:state` cookie | First-party sidebar layout, where the optional sidebar component is used | 7 days | Preference opt-in |

The current dashboard does not mount the shared sidebar component. Its persistence
is nevertheless consent-gated, so using it later cannot silently set this cookie.
Rejection/withdrawal removes this optional cookie, not the sign-in session.
Invalid, expired, or older-version choices prompt again. Tabs synchronise changes.
If local storage is blocked, the choice applies only to the current page visit;
optional cookie writes still fail closed.

No advertising cookies, external analytics SDKs, or third-party tracking scripts
are installed. Server-side referral reports use account/referral events rather
than browser tracking cookies; the cookie controls do not disable that processing
or delete account data. If new optional storage or trackers are added, gate their
initialisation and writes on valid category consent, clean them up on withdrawal,
update the inventory, and increment `CONSENT_VERSION` when purposes change.

This is a cookie-consent implementation, not a claim of overall GDPR compliance.
Before public launch, publish the operator's complete privacy notice (identity,
contact, processing purposes/legal bases, retention, processors, transfers and
data-subject rights) and review account-data handling separately.
