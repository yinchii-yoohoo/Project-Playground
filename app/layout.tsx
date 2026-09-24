import type { Metadata, Viewport } from "next";
import "./globals.css";
import { OfflineSupport } from "./offline";

export const metadata: Metadata = {
  title: "JAI — Money, made visible.",
  description:
    "A fast, focused way to track spending, budgets, recurring payments and monthly insights.",
  applicationName: "JAI",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "JAI",
  },
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}<OfflineSupport /></body>
    </html>
  );
}
