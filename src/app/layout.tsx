import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lead qualifier",
  description: "AI agent that qualifies leads and keeps HubSpot up to date",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
