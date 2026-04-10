import type { Metadata } from "next";
import "./styles.css";

export const metadata: Metadata = {
  title: "RemRem - Multi-channel reminders",
  description: "Create events and send reminders over email, Telegram, WhatsApp, and webhooks."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
