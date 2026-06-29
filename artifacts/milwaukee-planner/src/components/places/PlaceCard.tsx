import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Clock, DollarSign, Star } from "lucide-react";
import type { Place } from "@workspace/api-client-react";

interface PlaceCardProps {
  place: Place;
}

export function PlaceCard({ place }: PlaceCardProps) {
  return (
    <Card className="overflow-hidden hover:shadow-md transition-shadow group flex flex-col h-full bg-card">
      <div className="h-40 bg-muted relative overflow-hidden">
        {/* We'd put an image here if we had one in the data model. For now, a styled placeholder */}
        <div className="absolute inset-0 bg-gradient-to-br from-sidebar-primary/20 to-primary/20 flex items-center justify-center">
           <MapPin className="h-10 w-10 text-primary/40 group-hover:scale-110 transition-transform duration-500" />
        </div>
        {place.rating && (
          <div className="absolute top-2 right-2 bg-background/90 backdrop-blur-sm px-2 py-1 rounded text-sm font-medium flex items-center gap-1 shadow-sm">
            <Star className="w-3 h-3 fill-primary text-primary" />
            <span>{place.rating}</span>
          </div>
        )}
      </div>
      <CardContent className="p-4 flex-grow flex flex-col">
        <div className="flex justify-between items-start mb-2">
          <h4 className="font-serif font-bold text-lg leading-tight line-clamp-2 group-hover:text-primary transition-colors">
            {place.name}
          </h4>
        </div>
        <p className="text-sm text-muted-foreground line-clamp-3 mb-4 flex-grow">
          {place.description}
        </p>
        
        <div className="flex flex-wrap gap-2 mt-auto pt-4 border-t border-border/50">
          <Badge variant="secondary" className="bg-secondary/50 text-xs font-normal">
            {place.category}
          </Badge>
          {place.priceRange && (
            <div className="flex items-center text-xs text-muted-foreground">
              <DollarSign className="w-3 h-3 mr-1" />
              {place.priceRange}
            </div>
          )}
          {place.visitDuration && (
            <div className="flex items-center text-xs text-muted-foreground">
              <Clock className="w-3 h-3 mr-1" />
              {place.visitDuration}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
