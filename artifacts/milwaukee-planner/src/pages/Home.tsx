import { motion } from "framer-motion";
import { Link } from "wouter";
import { ArrowRight, MapPin, Coffee, Utensils, Building2, Star, Sparkles, Map } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGetFeaturedPlaces } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { PlaceCard } from "@/components/places/PlaceCard";

export default function Home() {
  const { data: featuredPlaces, isLoading } = useGetFeaturedPlaces();

  return (
    <div className="flex flex-col min-h-screen bg-white">

      {/* Hero */}
      <section className="relative w-full overflow-hidden bg-[#F5F0D8]">
        <div className="absolute inset-0 z-0">
          <img
            src="/hero-milwaukee.png"
            alt="Milwaukee Skyline"
            className="w-full h-full object-cover opacity-30"
          />
        </div>

        {/* Decorative blobs */}
        <div className="absolute top-0 right-0 w-96 h-96 rounded-full bg-primary/10 translate-x-1/3 -translate-y-1/3 blur-3xl" />
        <div className="absolute bottom-0 left-0 w-64 h-64 rounded-full bg-accent/10 -translate-x-1/3 translate-y-1/3 blur-3xl" />

        <div className="relative z-10 container mx-auto px-6 py-24 md:py-32">
          <div className="max-w-2xl">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: "easeOut" }}
            >
              <div className="inline-flex items-center gap-2 bg-white rounded-full px-4 py-1.5 text-sm font-semibold text-primary shadow-sm mb-6 border border-primary/20">
                <Sparkles className="h-3.5 w-3.5" />
                AI-Powered Travel Planning
              </div>

              <h1 className="text-5xl md:text-6xl font-black text-accent leading-tight mb-6">
                Discover the<br />
                <span className="text-primary">Soul of Milwaukee</span>
              </h1>

              <p className="text-lg text-foreground/70 mb-10 max-w-xl leading-relaxed font-medium">
                Your personal AI concierge for the Good Land. From hidden lakefront gems to iconic breweries — get a personalized day-by-day itinerary in seconds.
              </p>

              <div className="flex flex-wrap gap-4">
                <Link href="/plan">
                  <button className="inline-flex items-center gap-2 rounded-full bg-primary px-8 py-3.5 text-base font-bold text-white shadow-lg hover:bg-primary/90 hover:shadow-primary/30 hover:shadow-xl transition-all">
                    Plan Your Trip <ArrowRight className="h-4 w-4" />
                  </button>
                </Link>
                <Link href="/trips">
                  <button className="inline-flex items-center gap-2 rounded-full border-2 border-accent px-8 py-3.5 text-base font-bold text-accent hover:bg-accent hover:text-white transition-all">
                    My Trips <Map className="h-4 w-4" />
                  </button>
                </Link>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Stats bar */}
        <div className="relative z-10 border-t border-black/10 bg-white/70 backdrop-blur">
          <div className="container mx-auto px-6 py-4">
            <div className="flex flex-wrap gap-8 text-sm font-semibold text-foreground/60">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-primary" />
                30+ curated Milwaukee spots
              </div>
              <div className="flex items-center gap-2">
                <Star className="h-4 w-4 text-primary" />
                AI-personalized itineraries
              </div>
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                Chat to refine your plan
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Places */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-black text-accent mb-4">
              Curated Experiences
            </h2>
            <p className="text-foreground/60 max-w-xl mx-auto font-medium">
              Hand-picked spots that define authentic Milwaukee — ready to drop straight into your itinerary.
            </p>
          </motion.div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="space-y-3">
                  <Skeleton className="h-48 w-full rounded-2xl" />
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              ))}
            </div>
          ) : featuredPlaces ? (
            <div className="space-y-16">
              <CategorySection title="Where to Stay" icon={<Building2 className="w-5 h-5" />} places={featuredPlaces.hotels} color="bg-primary" />
              <CategorySection title="Local Flavors" icon={<Utensils className="w-5 h-5" />} places={featuredPlaces.restaurants} color="bg-accent" />
              <CategorySection title="Must See" icon={<MapPin className="w-5 h-5" />} places={featuredPlaces.attractions} color="bg-[#F5A623]" />
              <CategorySection title="Coffee Culture" icon={<Coffee className="w-5 h-5" />} places={featuredPlaces.cafes} color="bg-[#17A2B8]" />
            </div>
          ) : null}
        </div>
      </section>

      {/* CTA Banner */}
      <section className="py-20 bg-accent">
        <div className="container mx-auto px-6 text-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="text-4xl font-black text-white mb-4">
              Ready to explore Milwaukee?
            </h2>
            <p className="text-white/70 mb-8 font-medium max-w-md mx-auto">
              Tell us your travel style and our AI will craft the perfect itinerary in seconds.
            </p>
            <Link href="/plan">
              <button className="inline-flex items-center gap-2 rounded-full bg-primary px-8 py-3.5 text-base font-bold text-white shadow-lg hover:bg-primary/90 transition-all">
                Get Started <ArrowRight className="h-4 w-4" />
              </button>
            </Link>
          </motion.div>
        </div>
      </section>
    </div>
  );
}

function CategorySection({
  title, icon, places, color,
}: {
  title: string;
  icon: React.ReactNode;
  places: any[];
  color: string;
}) {
  if (!places || places.length === 0) return null;
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5 }}
    >
      <div className="flex items-center gap-3 mb-6">
        <div className={`${color} text-white p-2 rounded-xl`}>{icon}</div>
        <h3 className="text-2xl font-bold text-accent">{title}</h3>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {places.slice(0, 4).map((place) => (
          <PlaceCard key={place.id} place={place} />
        ))}
      </div>
    </motion.div>
  );
}
