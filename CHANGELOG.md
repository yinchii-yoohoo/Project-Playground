# JAI releases

## 0.2.1 — 2026-09-24

- Use new URLs for the in-app logo, favicon, Apple touch icon, PWA icons and manifest so previously cached artwork is replaced after deployment.
- Refresh the offline cache and check for service-worker updates when the app opens.
- Restore point: GitHub branch `v0.2.0` keeps the previous release source.

## 0.2.0 — 2026-09-24

- Four tabs: Add, Calendar, Recurring, Dashboard. Calendar's selected-day details open in a bottom sheet.
- Spending-only budget, configurable start day, remaining balance and daily allowance; category mix and six-month actual-spending trend.
- Custom recurring schedules, per-item reminder lead time, pause with Undo and resume from a selected next due date.
- Device-local profile and black-and-tan icon across favicon, Apple icon and PWA sizes; eager local cache for service logos.
- Existing `jai.data.v2` and version 2 backups remain readable. No cloud sync or closed-app push notification in this release.
- Existing installations receive the six new default categories once, without reviving any category they have already hidden.

Code restore point: GitHub branch `v0.1-before-native-ui` points to the commit that preceded this release. A code revert does not change records already stored in a browser.
