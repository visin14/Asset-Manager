import { Router, type IRouter } from "express";
import { ilike, or, eq } from "drizzle-orm";
import { db, placesTable } from "@workspace/db";
import { ListPlacesQueryParams, ListPlacesResponse, GetFeaturedPlacesResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/places/featured", async (_req, res): Promise<void> => {
  const all = await db.select().from(placesTable);
  const hotels = all.filter(p => p.category === "hotel").slice(0, 6);
  const restaurants = all.filter(p => p.category === "restaurant").slice(0, 6);
  const attractions = all.filter(p => p.category === "attraction").slice(0, 6);
  const cafes = all.filter(p => p.category === "cafe").slice(0, 6);
  res.json(GetFeaturedPlacesResponse.parse({ hotels, restaurants, attractions, cafes }));
});

router.get("/places", async (req, res): Promise<void> => {
  const query = ListPlacesQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  let places;
  if (query.data.category && query.data.search) {
    places = await db.select().from(placesTable).where(
      eq(placesTable.category, query.data.category)
    );
    const search = query.data.search.toLowerCase();
    places = places.filter(p =>
      p.name.toLowerCase().includes(search) ||
      p.description.toLowerCase().includes(search)
    );
  } else if (query.data.category) {
    places = await db.select().from(placesTable).where(eq(placesTable.category, query.data.category));
  } else if (query.data.search) {
    const search = `%${query.data.search}%`;
    places = await db.select().from(placesTable).where(
      or(
        ilike(placesTable.name, search),
        ilike(placesTable.description, search)
      )
    );
  } else {
    places = await db.select().from(placesTable);
  }

  res.json(ListPlacesResponse.parse(places));
});

export default router;
