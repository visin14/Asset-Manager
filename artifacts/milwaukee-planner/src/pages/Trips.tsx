import { Link } from "wouter";
import { useListTrips, useDeleteTrip, getListTripsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Trash2, Calendar, Users, Wallet, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function Trips() {
  const { data: trips, isLoading } = useListTrips();
  const deleteTrip = useDeleteTrip();
  const queryClient = useQueryClient();

  const handleDelete = (id: number, e: React.MouseEvent) => {
    e.preventDefault(); // Prevent navigating to the trip link
    if (confirm("Are you sure you want to delete this trip?")) {
      deleteTrip.mutate(
        { id },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListTripsQueryKey() });
          }
        }
      );
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto py-12 px-4">
        <h1 className="text-4xl font-serif font-bold mb-8">My Trips</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="flex flex-col h-[250px]">
              <CardHeader><Skeleton className="h-6 w-2/3" /></CardHeader>
              <CardContent className="flex-grow space-y-4">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-4 w-3/4" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!trips || trips.length === 0) {
    return (
      <div className="container mx-auto py-20 px-4 text-center max-w-xl">
        <div className="bg-muted w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6">
          <Calendar className="w-10 h-10 text-muted-foreground" />
        </div>
        <h1 className="text-3xl font-serif font-bold mb-4">No trips planned yet</h1>
        <p className="text-muted-foreground mb-8 text-lg">
          Your Milwaukee adventure awaits. Let our AI concierge craft the perfect itinerary for your style.
        </p>
        <Button asChild size="lg" className="font-serif">
          <Link href="/plan">Start Planning</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-12 px-4">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-4xl font-serif font-bold">My Trips</h1>
          <p className="text-muted-foreground mt-2">Your saved Milwaukee itineraries.</p>
        </div>
        <Button asChild variant="outline">
          <Link href="/plan">New Trip</Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {trips.map((trip) => (
          <Link key={trip.id} href={`/trips/${trip.id}`}>
            <Card className="flex flex-col h-full hover:shadow-lg transition-all hover:border-primary/50 cursor-pointer group">
              <CardHeader>
                <div className="flex justify-between items-start gap-4">
                  <CardTitle className="font-serif text-xl line-clamp-2 group-hover:text-primary transition-colors">
                    {trip.name}
                  </CardTitle>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 text-muted-foreground hover:text-destructive shrink-0 z-10"
                    onClick={(e) => handleDelete(trip.id, e)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="flex-grow">
                <div className="space-y-3">
                  <div className="flex items-center text-sm text-muted-foreground">
                    <Calendar className="w-4 h-4 mr-2" />
                    {trip.days} Days • {trip.pace} pace
                  </div>
                  <div className="flex items-center text-sm text-muted-foreground">
                    <Users className="w-4 h-4 mr-2" />
                    {trip.travelers} Travelers • {trip.groupType}
                  </div>
                  <div className="flex items-center text-sm text-muted-foreground capitalize">
                    <Wallet className="w-4 h-4 mr-2" />
                    {trip.budget} budget
                  </div>
                </div>
                
                <div className="flex flex-wrap gap-2 mt-6">
                  {trip.interests.slice(0, 3).map(interest => (
                    <Badge key={interest} variant="secondary" className="font-normal text-xs bg-secondary/50">
                      {interest}
                    </Badge>
                  ))}
                  {trip.interests.length > 3 && (
                    <Badge variant="secondary" className="font-normal text-xs bg-secondary/50">
                      +{trip.interests.length - 3} more
                    </Badge>
                  )}
                </div>
              </CardContent>
              <CardFooter className="border-t pt-4 text-sm text-muted-foreground flex justify-between">
                <span>Created {format(new Date(trip.createdAt), "MMM d, yyyy")}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform text-primary" />
              </CardFooter>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
