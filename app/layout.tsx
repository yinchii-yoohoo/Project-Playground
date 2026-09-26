import type { Metadata, Viewport } from "next";
import "./globals.css";
import { OfflineSupport } from "./offline";

export const metadata: Metadata = {
  title: "JAI — Money, made visible.",
  description:
    "A fast, focused way to track spending, budgets, recurring payments and monthly insights.",
  applicationName: "JAI",
  manifest: "/manifest-v4.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "JAI",
  },
  icons: {
    icon: "/favicon-v4.png",
    shortcut: "/favicon-v4.png",
    apple: "/apple-touch-icon-v4.png",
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
