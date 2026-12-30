import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "НомераПлюс — красивые номера Казахстана",
  description: "Маркетплейс красивых мобильных номеров Казахстана.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#6c3cff",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru">
      <body>{children}<div className="footer-container"><SiteFooter /></div></body>
    </html>
  );
}
