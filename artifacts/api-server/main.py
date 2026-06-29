import os
import json
import asyncio
from typing import Optional, List, AsyncIterator

import psycopg2
import psycopg2.extras
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from google import genai
from google.genai import types

DATABASE_URL = os.environ["DATABASE_URL"]
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY") or os.environ.get("AI_INTEGRATIONS_GEMINI_API_KEY")

if not GEMINI_API_KEY:
    raise RuntimeError("GEMINI_API_KEY environment variable is required")

gemini_client = genai.Client(api_key=GEMINI_API_KEY)

app = FastAPI(root_path="/api")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_conn():
    conn = psycopg2.connect(DATABASE_URL, cursor_factory=psycopg2.extras.RealDictCursor)
    conn.autocommit = True
    return conn


def db_fetchall(query: str, params=None):
    conn = get_conn()
    try:
        with conn.cursor() as cur:
            cur.execute(query, params)
            return [dict(row) for row in cur.fetchall()]
    finally:
        conn.close()


def db_fetchone(query: str, params=None):
    conn = get_conn()
    try:
        with conn.cursor() as cur:
            cur.execute(query, params)
            row = cur.fetchone()
            return dict(row) if row else None
    finally:
        conn.close()


def db_execute(query: str, params=None):
    conn = get_conn()
    try:
        with conn.cursor() as cur:
            cur.execute(query, params)
            try:
                row = cur.fetchone()
                return dict(row) if row else None
            except psycopg2.ProgrammingError:
                return None
    finally:
        conn.close()


# ── Pydantic models ──────────────────────────────────────────────────────────

class CreateTripBody(BaseModel):
    name: str
    days: int
    budget: str
    travelers: int
    groupType: str
    interests: List[str]
    transportation: str
    pace: str
    foodPreferences: Optional[str] = None
    accessibility: Optional[str] = None
    hotelRating: Optional[int] = None


class GenerateItineraryBody(BaseModel):
    tripId: int


class ChatWithPlannerBody(BaseModel):
    tripId: int
    message: str
    currentItinerary: str


# ── Health ───────────────────────────────────────────────────────────────────

@app.get("/healthz")
def healthz():
    return {"status": "ok"}


# ── Places ───────────────────────────────────────────────────────────────────

@app.get("/places/featured")
def get_featured_places():
    all_places = db_fetchall("SELECT * FROM places")
    return {
        "hotels":      [p for p in all_places if p["category"] == "hotel"][:6],
        "restaurants": [p for p in all_places if p["category"] == "restaurant"][:6],
        "attractions": [p for p in all_places if p["category"] == "attraction"][:6],
        "cafes":       [p for p in all_places if p["category"] == "cafe"][:6],
    }


@app.get("/places")
def list_places(
    category: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
):
    if category and search:
        rows = db_fetchall(
            "SELECT * FROM places WHERE category = %s AND (LOWER(name) LIKE %s OR LOWER(description) LIKE %s)",
            (category, f"%{search.lower()}%", f"%{search.lower()}%"),
        )
    elif category:
        rows = db_fetchall("SELECT * FROM places WHERE category = %s", (category,))
    elif search:
        rows = db_fetchall(
            "SELECT * FROM places WHERE name ILIKE %s OR description ILIKE %s",
            (f"%{search}%", f"%{search}%"),
        )
    else:
        rows = db_fetchall("SELECT * FROM places")
    return rows


# ── Trips ────────────────────────────────────────────────────────────────────

@app.get("/trips")
def list_trips():
    return db_fetchall("SELECT * FROM trips ORDER BY created_at ASC")


@app.post("/trips", status_code=201)
def create_trip(body: CreateTripBody):
    row = db_execute(
        """INSERT INTO trips
           (name, days, budget, travelers, group_type, interests, transportation, pace,
            food_preferences, accessibility, hotel_rating)
           VALUES (%s, %s, %s, %s, %s, %s::jsonb, %s, %s, %s, %s, %s)
           RETURNING *""",
        (
            body.name, body.days, body.budget, body.travelers,
            body.groupType, json.dumps(body.interests), body.transportation, body.pace,
            body.foodPreferences, body.accessibility, body.hotelRating,
        ),
    )
    if not row:
        raise HTTPException(status_code=500, detail="Failed to create trip")
    return row


@app.get("/trips/{trip_id}")
def get_trip(trip_id: int):
    row = db_fetchone("SELECT * FROM trips WHERE id = %s", (trip_id,))
    if not row:
        raise HTTPException(status_code=404, detail="Trip not found")
    return row


@app.delete("/trips/{trip_id}", status_code=204)
def delete_trip(trip_id: int):
    row = db_execute("DELETE FROM trips WHERE id = %s RETURNING id", (trip_id,))
    if not row:
        raise HTTPException(status_code=404, detail="Trip not found")


# ── Itinerary helpers ────────────────────────────────────────────────────────

def build_system_prompt(places: list) -> str:
    lines = []
    for p in places:
        parts = [f"- {p['name']} ({p['category']}): {p['description']} | Address: {p['address']}"]
        if p.get("rating"):
            parts.append(f"Rating: {p['rating']}/5")
        if p.get("price_range"):
            parts.append(f"Price: {p['price_range']}")
        if p.get("hours"):
            parts.append(f"Hours: {p['hours']}")
        if p.get("entry_fee"):
            parts.append(f"Entry: {p['entry_fee']}")
        if p.get("visit_duration"):
            parts.append(f"Duration: {p['visit_duration']}")
        if p.get("family_friendly") is not None:
            parts.append(f"Family-friendly: {'Yes' if p['family_friendly'] else 'No'}")
        lines.append(" | ".join(parts))

    places_list = "\n".join(lines)
    return f"""You are an expert Milwaukee, Wisconsin travel concierge AI. You create detailed, personalized, optimized travel itineraries for Milwaukee.

MILWAUKEE PLACES DATABASE:
{places_list}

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
- Do NOT use emojis in the output"""


async def stream_gemini(system_prompt: str, user_message: str) -> AsyncIterator[str]:
    loop = asyncio.get_event_loop()

    def run_stream():
        return list(gemini_client.models.generate_content_stream(
            model="gemini-2.5-flash",
            contents=user_message,
            config=types.GenerateContentConfig(
                system_instruction=system_prompt,
                max_output_tokens=8192,
            ),
        ))

    chunks = await loop.run_in_executor(None, run_stream)
    for chunk in chunks:
        text = chunk.text
        if text:
            yield text


# ── Itinerary routes ─────────────────────────────────────────────────────────

@app.post("/itinerary/generate")
async def generate_itinerary(body: GenerateItineraryBody):
    trip = db_fetchone("SELECT * FROM trips WHERE id = %s", (body.tripId,))
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")

    all_places = db_fetchall("SELECT * FROM places")
    system_prompt = build_system_prompt(all_places)

    interests = trip.get("interests") or []
    food_prefs = trip.get("food_preferences")
    accessibility = trip.get("accessibility")
    hotel_rating = trip.get("hotel_rating")

    user_prompt = f"""Create a {trip['days']}-day Milwaukee travel itinerary with the following preferences:
- Budget level: {trip['budget']}
- Number of travelers: {trip['travelers']}
- Group type: {trip['group_type']}
- Interests: {', '.join(interests)}
- Preferred transportation: {trip['transportation']}
- Travel pace: {trip['pace']}""" + (f"\n- Food preferences: {food_prefs}" if food_prefs else "") + \
        (f"\n- Accessibility needs: {accessibility}" if accessibility else "") + \
        (f"\n- Preferred hotel rating: {hotel_rating} stars" if hotel_rating else "") + """

Please create a complete, detailed, optimized itinerary using places from the Milwaukee database. Group nearby locations together, suggest realistic travel times, and make it feel like a premium personal travel guide."""

    async def sse_generator():
        full_itinerary = ""
        try:
            async for text in stream_gemini(system_prompt, user_prompt):
                full_itinerary += text
                yield f"data: {json.dumps({'content': text})}\n\n"

            db_execute(
                "UPDATE trips SET itinerary = %s WHERE id = %s",
                (full_itinerary, trip["id"]),
            )
            yield f"data: {json.dumps({'done': True})}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'error': 'Failed to generate itinerary'})}\n\n"

    return StreamingResponse(sse_generator(), media_type="text/event-stream", headers={
        "Cache-Control": "no-cache",
        "Connection": "keep-alive",
        "X-Accel-Buffering": "no",
    })


@app.post("/itinerary/chat")
async def chat_with_planner(body: ChatWithPlannerBody):
    trip = db_fetchone("SELECT * FROM trips WHERE id = %s", (body.tripId,))
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")

    all_places = db_fetchall("SELECT * FROM places")
    system_prompt = build_system_prompt(all_places) + f"""

CURRENT ITINERARY:
{body.currentItinerary}

The user wants to modify or get information about their itinerary. Respond helpfully and concisely. If they ask to change the itinerary, provide the updated version in full Markdown. If they ask a question, answer it directly."""

    async def sse_generator():
        full_response = ""
        try:
            async for text in stream_gemini(system_prompt, body.message):
                full_response += text
                yield f"data: {json.dumps({'content': text})}\n\n"

            if "##" in full_response and len(full_response) > 500:
                db_execute(
                    "UPDATE trips SET itinerary = %s WHERE id = %s",
                    (full_response, trip["id"]),
                )
            yield f"data: {json.dumps({'done': True})}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'error': 'Failed to process request'})}\n\n"

    return StreamingResponse(sse_generator(), media_type="text/event-stream", headers={
        "Cache-Control": "no-cache",
        "Connection": "keep-alive",
        "X-Accel-Buffering": "no",
    })
