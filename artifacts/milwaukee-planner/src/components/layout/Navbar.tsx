import { Link, useLocation } from "wouter";

function DiamondLogo() {
  return (
    <svg width="36" height="36" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M18 2L34 18L18 34L2 18Z" fill="none"/>
      {/* Top segment - red */}
      <path d="M18 2L34 18L18 18Z" fill="#E8192C"/>
      {/* Left segment - deep purple */}
      <path d="M18 2L18 18L2 18Z" fill="#2D1B8B"/>
      {/* Bottom-right segment - orange/gold */}
      <path d="M34 18L18 34L18 18Z" fill="#F5A623"/>
      {/* Bottom-left segment - teal */}
      <path d="M18 18L18 34L2 18Z" fill="#17A2B8"/>
    </svg>
  );
}

export function Navbar() {
  const [location] = useLocation();

  const linkClass = (href: string) =>
    `text-sm font-semibold transition-colors ${
      location === href
        ? "text-primary"
        : "text-foreground/70 hover:text-primary"
    }`;

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-border bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80">
      <div className="container mx-auto flex h-16 items-center px-6">
        <Link href="/" className="mr-10 flex items-center gap-2.5 group">
          <DiamondLogo />
          <span className="font-sans text-xl font-bold tracking-tight text-accent underline decoration-2 underline-offset-2">
            MKE Guide
          </span>
        </Link>

        <div className="flex flex-1 items-center justify-end gap-8">
          <Link href="/plan" className={linkClass("/plan")}>
            Plan a Trip
          </Link>
          <Link href="/trips" className={linkClass("/trips")}>
            My Trips
          </Link>
          <Link
            href="/plan"
            className="ml-2 inline-flex items-center rounded-full bg-primary px-5 py-2 text-sm font-bold text-white shadow-sm hover:bg-primary/90 transition-colors"
          >
            Get Started
          </Link>
        </div>
      </div>
    </nav>
  );
}
