import type { Metadata } from "next";
import {
  Barlow_Condensed,
  Cormorant_Garamond,
  Great_Vibes,
  Space_Grotesk,
} from "next/font/google";
import { Suspense } from "react";
import { CartProvider } from "@/components/CartProvider";
import { CartDrawer } from "@/components/CartDrawer";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { SearchModal } from "@/components/SearchModal";
import { ThemeProvider } from "@/components/ThemeProvider";
import "./globals.css";

const barlowCondensed = Barlow_Condensed({
  variable: "--font-barlow-condensed",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
});

const greatVibes = Great_Vibes({
  variable: "--font-great-vibes",
  subsets: ["latin"],
  weight: ["400"],
});

export const metadata: Metadata = {
  title: "SNAG WORLDWIDE — Luxury Underground Streetwear",
  description:
    "Not made to fit in. Premium graphic T-shirts, oversized silhouettes, and structured streetwear caps crafted by SNAG Worldwide.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${barlowCondensed.variable} ${spaceGrotesk.variable} ${cormorant.variable} ${greatVibes.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col theme-canvas selection:bg-[#C5A15A] selection:text-[#080808]">
        <div className="film-grain" aria-hidden="true" />
        <ThemeProvider>
          <CartProvider>
            <Suspense
              fallback={
                <header className="fixed top-0 inset-x-0 z-40 h-20 theme-canvas border-b theme-border" />
              }
            >
              <Navbar />
            </Suspense>
            <CartDrawer />
            <SearchModal />
            <main className="flex-1">{children}</main>
            <Footer />
          </CartProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
