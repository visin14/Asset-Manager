import { Link, useLocation } from "wouter";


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
          <img src="/mke-logo.png" alt="Milwaukee Guide logo" className="h-9 w-9 object-contain" />
          <span className="font-sans text-xl font-bold tracking-tight text-accent underline decoration-2 underline-offset-2">
            Milwaukee Guide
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
