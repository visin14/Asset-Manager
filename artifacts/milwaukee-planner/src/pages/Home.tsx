import { motion } from "framer-motion";
import { Link } from "wouter";
import { ArrowRight, MapPin, Coffee, Utensils, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGetFeaturedPlaces } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { PlaceCard } from "@/components/places/PlaceCard";

export default function Home() {
  const { data: featuredPlaces, isLoading } = useGetFeaturedPlaces();

  return (
    <div className="flex flex-col min-h-screen">
      {/* Hero Section */}
      <section className="relative w-full h-[80vh] min-h-[600px] flex items-center justify-center overflow-hidden bg-sidebar-primary">
        <div className="absolute inset-0 z-0">
          <img
            src="/hero-milwaukee.png"
            alt="Milwaukee Skyline"
            className="w-full h-full object-cover opacity-60"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
        </div>
        
        <div className="relative z-10 container mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="max-w-3xl mx-auto"
          >
            <h1 className="text-5xl md:text-7xl font-serif font-bold text-white mb-6 leading-tight">
              Discover the Soul of <span className="text-primary">Milwaukee</span>
            </h1>
            <p className="text-lg md:text-xl text-gray-200 mb-10 max-w-2xl mx-auto font-sans leading-relaxed">
              Your personal AI concierge for the Good Land. From hidden lakefront gems to iconic breweries, let us craft your perfect Milwaukee experience.
            </p>
            <Button asChild size="lg" className="text-lg px-8 h-14 bg-primary text-primary-foreground hover:bg-primary/90 font-serif">
              <Link href="/plan" className="flex items-center">
                Plan Your Trip <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
          </motion.div>
        </div>
      </section>

      {/* Featured Places */}
      <section className="py-20 bg-background">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-serif font-bold mb-4">Curated Experiences</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              A glimpse into the authentic Milwaukee. Hand-picked spots that define our city.
            </p>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="space-y-3">
                  <Skeleton className="h-48 w-full rounded-lg" />
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              ))}
            </div>
          ) : featuredPlaces ? (
            <div className="space-y-16">
              <CategorySection title="Where to Stay" icon={<Building2 className="w-6 h-6" />} places={featuredPlaces.hotels} />
              <CategorySection title="Local Flavors" icon={<Utensils className="w-6 h-6" />} places={featuredPlaces.restaurants} />
              <CategorySection title="Must See" icon={<MapPin className="w-6 h-6" />} places={featuredPlaces.attractions} />
              <CategorySection title="Coffee Culture" icon={<Coffee className="w-6 h-6" />} places={featuredPlaces.cafes} />
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}

function CategorySection({ title, icon, places }: { title: string; icon: React.ReactNode; places: any[] }) {
  if (!places || places.length === 0) return null;
  return (
    <div>
      <div className="flex items-center gap-3 mb-6 border-b pb-2">
        <div className="text-primary">{icon}</div>
        <h3 className="text-2xl font-serif font-bold">{title}</h3>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {places.slice(0, 4).map((place) => (
          <PlaceCard key={place.id} place={place} />
        ))}
      </div>
    </div>
  );
}
