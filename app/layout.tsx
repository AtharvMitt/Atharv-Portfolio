import type { Metadata } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import "./globals.css";

const body = localFont({
  src: "../node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2",
  variable: "--font-body",
  weight: "100 1000",
});
const display = localFont({
  src: "../node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2",
  variable: "--font-display",
});
const hand = localFont({
  src: "../node_modules/@fontsource/kalam/files/kalam-latin-400-normal.woff2",
  variable: "--font-hand",
});

export const metadata: Metadata = {
  title: "Atharv Mittal | Full-stack & Quant Developer",
  description:
    "I'm Atharv, a computer science student at PES University in Bengaluru. I build full-stack apps and quantitative trading systems.",
};

const restoreTheme = `try {
  if (localStorage.getItem('theme') === 'light') document.documentElement.dataset.theme = 'light';
} catch {}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="dark" className={`${body.variable} ${display.variable} ${hand.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: restoreTheme }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
