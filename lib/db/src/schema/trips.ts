import { pgTable, text, serial, integer, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const tripsTable = pgTable("trips", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  days: integer("days").notNull(),
  budget: text("budget").notNull(),
  travelers: integer("travelers").notNull(),
  groupType: text("group_type").notNull(),
  interests: jsonb("interests").$type<string[]>().notNull().default([]),
  transportation: text("transportation").notNull(),
  pace: text("pace").notNull(),
  foodPreferences: text("food_preferences"),
  accessibility: text("accessibility"),
  hotelRating: integer("hotel_rating"),
  itinerary: text("itinerary"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertTripSchema = createInsertSchema(tripsTable).omit({ id: true, createdAt: true });
export type InsertTrip = z.infer<typeof insertTripSchema>;
export type Trip = typeof tripsTable.$inferSelect;
