# JAI

**Money, made visible.**

A mobile-first expense and recurring-payment tracker designed for fast, low-friction daily use.

Live app: [spend-simple.cinelli-yee.chatgpt.site](https://spend-simple.cinelli-yee.chatgpt.site)

## Features

- Fast expense entry with an on-screen numeric keypad
- Custom categories with editable names, icons, colors, and drag-to-reorder
- Eight quick categories plus a contextual **More** slot
- Monthly subscriptions, loans, and recurring-payment tracking
- Service presets for commonly used platforms in Thailand, including Viu, WeTV, iQIYI, MONOMAX, Netflix, Disney+, HBO Max, ChatGPT, and Claude
- Calendar showing daily expenses and recurring payments in separate visual styles
- Swipe left or right to change calendar months
- Responsive mobile layout with light and dark themes
- Local-first persistence using `localStorage`
- Edit expenses and undo additions, edits, deletions, or paid confirmations
- Hide categories without losing historical receipts
- JSON backup, validation and confirmation before restoring
- Calendar separates actual spending from scheduled recurring payments
- Mark a due payment paid once; stop tracking while keeping recorded receipts
- Production service worker caches the app shell and same-origin assets for offline reuse
- Fixed Add and Calendar screens with a four-tab dock; Calendar opens day details in a sheet
- Dashboard for category mix, six-month trends, and spending-only budget allowance
- Custom recurring cycles, reminders while the app is open, and safe pause/resume
- Local profile name and personalized greetings; refreshed black-and-tan PWA icon

## Data and offline safety

Data stays in this browser, not a cloud account. Export a backup in Settings before changing devices or domains. Clearing site data removes local records. Legacy `spend.*` data migrates to one `jai.data.v2` snapshot without deleting the legacy keys. Restore validates all records before replacement and keeps the previous snapshot in `jai.before-restore` when available.

Scheduled bills are forecasts, not confirmed spending. Mark paid creates a receipt dated today and prevents a second linked receipt for the same due date. It cannot identify an equivalent manually entered expense. Editing a recurring schedule does not rewrite existing receipts.

Offline caching runs only in production and needs a successful online visit first. It caches no third-party requests or APIs. Real-device iOS/PWA offline and update behavior still require deployment QA. Cloudflare deployment is paused; source changes are not automatically a live release.

## Tech stack

- React 19
- Next.js 16 / Vinext
- TypeScript
- Tailwind CSS
- Base UI and Lucide icons
- dnd-kit for category reordering
- Cloudflare Workers-compatible build

## Run locally

Requirements: Node.js 22.13+ and pnpm 11.

```bash
pnpm install
pnpm dev
```

Create a production build with:

```bash
pnpm build
```

Run regression tests with `pnpm test` and type-check with `pnpm exec tsc --noEmit`.

## Current data model

This prototype stores categories, expenses, and recurring payments in the browser. Authentication and a shared cloud database are not implemented yet.

Budget is for discretionary Spending only. The monthly cycle can start on days 1–31; short months clamp to their final day. Unused budget carries forward within a cycle and resets for the next one. Recurring receipts are excluded from that budget but appear under Recurring and All in Dashboard.

Reminders display when JAI is opened or remains open, with system notifications if permission is granted. This release does not send background push while the app is closed. The version 2 JSON backup format remains compatible; new profile fields default safely for older backups.

## Version history

- `v0.1-before-native-ui` branch: original snapshot, before this release.
- `v0.2.0` commit on `main`: current release. To revert code, check out the snapshot branch or use GitHub's **Revert** action on the v0.2.0 commit. Back up in-app data separately before changing domains, reinstalling, or clearing browser storage.
