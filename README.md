# SNAG WORLDWIDE — Premium Streetwear E-Commerce Storefront

Full-stack dark & light luxury streetwear e-commerce platform built with **Next.js 16 (App Router)**, **TypeScript**, **Tailwind CSS**, and **SQLite (`node:sqlite`)**.

## Key Features

- **Dark & Light Mode Switcher**: Instant theme toggle in the navigation bar switching seamlessly between **Deep Black (`#080808`)** dark luxury mode and **Editorial Off-White (`#F5F3EE`)** light mode, paired with the official **SNAG®** logo.
- **Editorial Brand Storefront (`/`, `/shop`, `/product/[slug]`, `/about`)**:
  - Replaceable studio garment & campaign photography placeholders — upload your actual product photos (`Front`, `Back`, `Detail`, `Model`) and campaign visuals directly from `/admin`.
  - Persistent slide-out shopping bag (`localStorage`), live product search overlay, category & collection filtering (`All Products`, `T-Shirts`, `Caps`, `New Arrivals`, `Best Sellers`, `Limited Drops`), and price sorting.
- **Philippine Checkout + Manual QR Payment + Google Form Receipt Workflow (`/checkout`, `/checkout/pay/[ref]`, `/orders/[ref]`, `/track`)**:
  - Configurable Philippine payment methods: **GCash**, **Maya**, **Bank Transfer**, and optional **Cash on Delivery**.
  - Displays only the **actual uploaded QR code image** managed in `/admin`, with QR image download button, exact order total, and unique Order Reference Number (`SNAG-YYYYMMDD-XXXX`).
  - **Google Form Receipt Integration**: Supports prefilled fields, iframe embed + prominent launch button, Google account sign-in notice for file upload, and real-time **Google Apps Script** webhook confirmation (`/api/webhooks/google-form`), plus a direct receipt upload fallback.
- **Store Owner Admin Dashboard (`/admin`)**:
  - Protected by server-side HMAC-SHA256 HTTP-only cookie authentication (credentials configured in `.env.local`).
  - **Orders & Payments Monitoring**, **QR Codes & Google Form Setup**, and **Product & Media Manager**.

## Local Setup

1. Review `.env.local` (copied from `.env.example`) and customize `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `AUTH_SECRET`.
2. Double-click `start-store.bat` or run:
   ```bat
   npm.cmd run dev
   ```
3. Visit `http://localhost:3000` for the storefront and `http://localhost:3000/admin` for the Owner Dashboard.
