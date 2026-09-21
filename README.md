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

## Current data model

This prototype stores categories, expenses, and recurring payments in the browser. Authentication and a shared cloud database are not implemented yet.
