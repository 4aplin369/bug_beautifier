import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bug Beautifier — превращает корявое в красивое",
  description: "AI cockpit for turning messy bug notes into clean QA reports."
};

export default function RootLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-grid">{children}</body>
    </html>
  );
}
