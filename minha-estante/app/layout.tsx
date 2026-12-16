import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";

const display = Fraunces({ subsets: ["latin"], variable: "--f-display", axes: ["opsz"], style: ["normal", "italic"] });
const sans = Inter({ subsets: ["latin"], variable: "--f-sans" });

export const metadata: Metadata = {
  title: "Minha Estante",
  description: "Minha estante pessoal de leituras",
};
export const viewport: Viewport = { themeColor: "#f6f0e6" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning className={`${display.variable} ${sans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
