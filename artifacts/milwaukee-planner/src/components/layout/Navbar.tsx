import { Link } from "wouter";
import { Map, Plane, Compass } from "lucide-react";

export function Navbar() {
  return (
    <nav className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto flex h-16 items-center px-4">
        <Link href="/" className="mr-8 flex items-center space-x-2">
          <Compass className="h-6 w-6 text-primary" />
          <span className="font-serif text-xl font-bold tracking-tight text-primary">
            Milwaukee AI
          </span>
        </Link>
        <div className="flex flex-1 items-center justify-end space-x-4">
          <nav className="flex items-center space-x-6 text-sm font-medium">
            <Link
              href="/plan"
              className="text-foreground/60 transition-colors hover:text-foreground"
            >
              Plan a Trip
            </Link>
            <Link
              href="/trips"
              className="text-foreground/60 transition-colors hover:text-foreground"
            >
              My Trips
            </Link>
          </nav>
        </div>
      </div>
    </nav>
  );
}
