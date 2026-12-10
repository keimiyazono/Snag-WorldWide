import Link from "next/link";

export function BrandMark({
  showScript = false,
  forceDarkSurface = false,
  className = "",
}: {
  showScript?: boolean;
  forceDarkSurface?: boolean;
  className?: string;
}) {
  return (
    <Link
      href="/"
      className={`group inline-flex items-center gap-3 ${className}`}
      aria-label="SNAG Worldwide Home"
    >
      <img
        src="/brand/snag-logo.png"
        alt="SNAG Worldwide"
        width={846}
        height={268}
        className={`h-8 sm:h-9 w-auto object-contain transition-opacity duration-300 group-hover:opacity-85 ${
          forceDarkSurface ? "snag-logo-on-dark" : "snag-logo-adaptive"
        }`}
      />
      {showScript && (
        <span className="font-script-brand text-xl theme-gold tracking-wide">
          Snag Worldwide
        </span>
      )}
    </Link>
  );
}
