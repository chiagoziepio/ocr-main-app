import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "Identity OCR",
  description: "Identity document OCR integration example",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
