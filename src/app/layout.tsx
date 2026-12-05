import type { Metadata } from "next";
import "./globals.css";
import "@/components/swivt/swivt.css";

export const metadata: Metadata = {
  title: "SWIVT — Good food. Good days.",
  description: "Discover restaurants, order food and follow your delivery with SWIVT.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
