"use client";

import { Menu, Moon, Search, ShoppingBag, Sun, User, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BrandMark } from "./BrandMark";
import { useCart } from "./CartProvider";
import { useTheme } from "./ThemeProvider";

const NAV_LINKS = [
  { label: "HOME", href: "/" },
  { label: "SHOP", href: "/shop" },
  { label: "T-SHIRTS", href: "/shop?category=t-shirts" },
  { label: "CAPS", href: "/shop?category=caps" },
  { label: "ABOUT", href: "/about" },
];

export function Navbar() {
  const pathname = usePathname();
  const { totalQuantity, hydrated, openCart, openSearch } = useCart();
  const { theme, toggleTheme } = useTheme();
  const [scrolled, setScrolled] = useState(false);
  const [openMenuPath, setOpenMenuPath] = useState<string | null>(null);
  const mobileOpen = openMenuPath === pathname;

  const isHome = pathname === "/";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const solidHeader = !isHome || scrolled || mobileOpen;

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-40 transition-all duration-500 ${
          solidHeader
            ? "theme-canvas border-b theme-border backdrop-blur-md"
            : "bg-gradient-to-b from-[#080808]/85 via-[#080808]/35 to-transparent border-b border-transparent text-white"
        }`}
      >
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12 h-20 flex items-center justify-between">
          {/* Mobile menu trigger */}
          <div className="flex items-center gap-3 lg:hidden">
            <button
              type="button"
              onClick={() =>
                setOpenMenuPath((prev) => (prev === pathname ? null : pathname))
              }
              className={`p-1.5 transition-colors cursor-pointer ${
                solidHeader
                  ? "theme-ink hover:text-[#C5A15A]"
                  : "text-white hover:text-[#C5A15A]"
              }`}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
            >
              {mobileOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>

          {/* Official SNAG Logo */}
          <BrandMark forceDarkSurface={!solidHeader} />

          {/* Desktop Navigation */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-9"
          >
            {NAV_LINKS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href.split("?")[0];
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={`relative text-[11px] font-medium tracking-[0.24em] uppercase transition-colors py-1 ${
                    active
                      ? solidHeader
                        ? "theme-gold font-semibold"
                        : "text-[#C5A15A]"
                      : solidHeader
                        ? "theme-ink-soft hover:opacity-75"
                        : "text-[#F5F3EE]/90 hover:text-white"
                  }`}
                >
                  {item.label}
                  <span
                    className={`absolute bottom-0 left-0 h-[1px] bg-[#C5A15A] transition-all duration-300 ${
                      active ? "w-full" : "w-0"
                    }`}
                  />
                </Link>
              );
            })}
          </nav>

          {/* Right Icon Utility Group + Theme Toggle */}
          <div className="flex items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={toggleTheme}
              className={`p-2 border transition-colors cursor-pointer inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] ${
                solidHeader
                  ? "theme-border theme-ink hover:border-[#C5A15A]"
                  : "border-white/25 text-white hover:border-[#C5A15A]"
              }`}
              aria-label={
                theme === "dark"
                  ? "Switch to Light Mode"
                  : "Switch to Dark Mode"
              }
              title={
                theme === "dark"
                  ? "Switch to Light Mode"
                  : "Switch to Dark Mode"
              }
            >
              {theme === "dark" ? (
                <Sun size={14} className="text-[#C5A15A]" />
              ) : (
                <Moon size={14} className="text-[#8E6A20]" />
              )}
              <span className="hidden xl:inline">
                {theme === "dark" ? "Light" : "Dark"}
              </span>
            </button>

            <button
              type="button"
              onClick={openSearch}
              className={`p-1.5 transition-colors cursor-pointer ${
                solidHeader
                  ? "theme-ink hover:text-[#C5A15A]"
                  : "text-[#F5F3EE]/90 hover:text-[#C5A15A]"
              }`}
              aria-label="Search products"
            >
              <Search size={19} strokeWidth={1.6} />
            </button>

            <Link
              href="/track"
              className={`p-1.5 transition-colors ${
                solidHeader
                  ? "theme-ink hover:text-[#C5A15A]"
                  : "text-[#F5F3EE]/90 hover:text-[#C5A15A]"
              }`}
              aria-label="Account and Order Tracking"
              title="Order Tracking & Account"
            >
              <User size={19} strokeWidth={1.6} />
            </Link>

            <button
              type="button"
              onClick={openCart}
              className={`relative p-1.5 transition-colors cursor-pointer ${
                solidHeader
                  ? "theme-ink hover:text-[#C5A15A]"
                  : "text-[#F5F3EE]/90 hover:text-[#C5A15A]"
              }`}
              aria-label="Shopping Bag"
            >
              <ShoppingBag size={19} strokeWidth={1.6} />
              {hydrated && totalQuantity > 0 && (
                <span className="absolute -top-1 -right-1.5 min-w-[18px] h-[18px] px-1 bg-[#C5A15A] text-[#080808] text-[10px] font-bold flex items-center justify-center leading-none">
                  {totalQuantity}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Full-Screen Mobile Editorial Menu */}
      <div
        className={`fixed inset-0 z-30 theme-canvas transition-all duration-500 lg:hidden ${
          mobileOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
      >
        <div className="h-full flex flex-col justify-between pt-28 pb-10 px-8">
          <nav className="flex flex-col gap-5">
            {NAV_LINKS.map((item, index) => (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setOpenMenuPath(null)}
                className="font-display text-5xl font-bold uppercase tracking-[0.04em] theme-ink hover:text-[#C5A15A] transition-colors border-b theme-border pb-4 flex items-baseline justify-between"
              >
                <span>{item.label}</span>
                <span className="text-xs font-sans tracking-[0.2em] theme-gold">
                  0{index + 1}
                </span>
              </Link>
            ))}
          </nav>

          <div className="space-y-4 border-t theme-border pt-6">
            <div className="flex items-center justify-between text-xs tracking-[0.2em] uppercase theme-ink-muted">
              <Link
                href="/track"
                onClick={() => setOpenMenuPath(null)}
                className="hover:opacity-80"
              >
                Track Order
              </Link>
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex items-center gap-2 theme-gold uppercase tracking-[0.18em] cursor-pointer"
              >
                {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
                {theme === "dark" ? "Light Mode" : "Dark Mode"}
              </button>
              <Link
                href="/cart"
                onClick={() => setOpenMenuPath(null)}
                className="hover:opacity-80"
              >
                Bag ({hydrated ? totalQuantity : 0})
              </Link>
            </div>
            <p className="font-script-brand text-2xl theme-gold">
              Snag Worldwide
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
