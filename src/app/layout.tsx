import type { Metadata } from "next";
import { Geist_Mono, Instrument_Sans, Poppins } from "next/font/google";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";
import "@/components/swivt/swivt.css";
import "@/components/swivt/customer.css";

const sans = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument" });
const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
});
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

export const metadata: Metadata = {
  title: "DumaBuy · Food delivery in Malawi",
  description: "Order from restaurants near you and have it brought to your door.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${poppins.variable} ${mono.variable}`}>
      <body className="bg-background font-sans text-foreground antialiased">
        <TooltipProvider>{children}</TooltipProvider>
      </body>
    </html>
  );
}
