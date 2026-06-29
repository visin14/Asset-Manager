import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, tripsTable, placesTable } from "@workspace/db";
import { GenerateItineraryBody, ChatWithPlannerBody } from "@workspace/api-zod";
import { ai } from "@workspace/integrations-gemini-ai";
import { logger } from "../lib/logger";

const router: IRouter = Router();

function buildSystemPrompt(places: { name: string; category: string; description: string; address: string; rating?: number | null; priceRange?: string | null; hours?: string | null; entryFee?: string | null; visitDuration?: string | null; familyFriendly?: boolean | null }[]): string {
  const placesList = places.map(p =>
    `- ${p.name} (${p.category}): ${p.description} | Address: ${p.address}${p.rating ? ` | Rating: ${p.rating}/5` : ""}${p.priceRange ? ` | Price: ${p.priceRange}` : ""}${p.hours ? ` | Hours: ${p.hours}` : ""}${p.entryFee ? ` | Entry: ${p.entryFee}` : ""}${p.visitDuration ? ` | Duration: ${p.visitDuration}` : ""}${p.familyFriendly !== null ? ` | Family-friendly: ${p.familyFriendly ? "Yes" : "No"}` : ""}`
  ).join("\n");

  return `You are an expert Milwaukee, Wisconsin travel concierge AI. You create detailed, personalized, optimized travel itineraries for Milwaukee.

MILWAUKEE PLACES DATABASE:
${placesList}

GUIDELINES:
- Optimize routes to minimize travel time and group nearby attractions
- Include breakfast/lunch/dinner recommendations at appropriate times
- Add coffee breaks naturally throughout the day
- Suggest best visiting times for each place
- Balance sightseeing with rest based on the requested pace
- Include travel time estimates between locations
- Add practical tips (parking, reservations, etc.)
- Suggest indoor alternatives if weather changes
- Include budget estimates for each day

FORMAT RULES:
- Output a beautiful, detailed day-by-day itinerary in Markdown
- Each day starts with a summary and ends with evening activity
- Use time blocks: 8:00 AM, 9:30 AM, etc.
- Include estimated duration and travel time for each activity
- Add a "Budget Estimate" section at the end
- Add a "Milwaukee Travel Tips" section at the end
- Do NOT use emojis in the output`;
}

router.post("/itinerary/generate", async (req, res): Promise<void> => {
  const parsed = GenerateItineraryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [trip] = await db.select().from(tripsTable).where(eq(tripsTable.id, parsed.data.tripId));
  if (!trip) {
    res.status(404).json({ error: "Trip not found" });
    return;
  }

  const allPlaces = await db.select().from(placesTable);

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  const userPrompt = `Create a ${trip.days}-day Milwaukee travel itinerary with the following preferences:
- Budget level: ${trip.budget}
- Number of travelers: ${trip.travelers}
- Group type: ${trip.groupType}
- Interests: ${trip.interests.join(", ")}
- Preferred transportation: ${trip.transportation}
- Travel pace: ${trip.pace}${trip.foodPreferences ? `\n- Food preferences: ${trip.foodPreferences}` : ""}${trip.accessibility ? `\n- Accessibility needs: ${trip.accessibility}` : ""}${trip.hotelRating ? `\n- Preferred hotel rating: ${trip.hotelRating} stars` : ""}

Please create a complete, detailed, optimized itinerary using places from the Milwaukee database. Group nearby locations together, suggest realistic travel times, and make it feel like a premium personal travel guide.`;

  let fullItinerary = "";

  try {
    const stream = await ai.models.generateContentStream({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: userPrompt }] }],
      config: {
        systemInstruction: buildSystemPrompt(allPlaces),
        maxOutputTokens: 8192,
      },
    });

    for await (const chunk of stream) {
      const text = chunk.text;
      if (text) {
        fullItinerary += text;
        res.write(`data: ${JSON.stringify({ content: text })}\n\n`);
      }
    }

    await db.update(tripsTable)
      .set({ itinerary: fullItinerary })
      .where(eq(tripsTable.id, trip.id));

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    logger.error({ err }, "Error generating itinerary");
    res.write(`data: ${JSON.stringify({ error: "Failed to generate itinerary" })}\n\n`);
    res.end();
  }
});

router.post("/itinerary/chat", async (req, res): Promise<void> => {
  const parsed = ChatWithPlannerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [trip] = await db.select().from(tripsTable).where(eq(tripsTable.id, parsed.data.tripId));
  if (!trip) {
    res.status(404).json({ error: "Trip not found" });
    return;
  }

  const allPlaces = await db.select().from(placesTable);

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  const systemPrompt = buildSystemPrompt(allPlaces) + `

CURRENT ITINERARY:
${parsed.data.currentItinerary}

The user wants to modify or get information about their itinerary. Respond helpfully and concisely. If they ask to change the itinerary, provide the updated version in full Markdown. If they ask a question, answer it directly.`;

  let fullResponse = "";

  try {
    const stream = await ai.models.generateContentStream({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: parsed.data.message }] }],
      config: {
        systemInstruction: systemPrompt,
        maxOutputTokens: 8192,
      },
    });

    for await (const chunk of stream) {
      const text = chunk.text;
      if (text) {
        fullResponse += text;
        res.write(`data: ${JSON.stringify({ content: text })}\n\n`);
      }
    }

    if (fullResponse.includes("##") && fullResponse.length > 500) {
      await db.update(tripsTable)
        .set({ itinerary: fullResponse })
        .where(eq(tripsTable.id, trip.id));
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    logger.error({ err }, "Error in planner chat");
    res.write(`data: ${JSON.stringify({ error: "Failed to process request" })}\n\n`);
    res.end();
  }
});

export default router;
