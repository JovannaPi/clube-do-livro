import type { Metadata, Viewport } from "next";
import { Caveat, Lora, Nunito } from "next/font/google";
import "./globals.css";

const hand = Caveat({ subsets: ["latin"], variable: "--f-hand", weight: ["500", "700"] });
const sans = Nunito({ subsets: ["latin"], variable: "--f-sans" });
const serif = Lora({ subsets: ["latin"], variable: "--f-serif", style: ["normal", "italic"], preload: false });

export const metadata: Metadata = {
  title: "Minha Estante",
  description: "Meu diário de leituras",
  applicationName: "Minha Estante",
  appleWebApp: { capable: true, title: "Estante", statusBarStyle: "default" },
  icons: { icon: "/icon-192.png", apple: "/apple-touch-icon.png" },
};
export const viewport: Viewport = { themeColor: "#f6f0e2" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning className={`${hand.variable} ${sans.variable} ${serif.variable}`}>
      <body>{children}</body>
    </html>
  );
}
