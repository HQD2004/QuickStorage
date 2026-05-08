import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "QuickStorage",
  description: "Multi-tenant inventory management for growing teams"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
