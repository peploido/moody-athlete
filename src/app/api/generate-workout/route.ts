import { NextRequest, NextResponse } from "next/server";
import type { CheckInData, UserProfile, WeatherInfo } from "@/types/workout";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "Missing GEMINI_API_KEY environment variable. Add it in .env.local (or Vercel Settings -> Environment Variables) and redeploy.",
      },
      { status: 500 }
    );
  }

  let body: { profile?: UserProfile; checkIn?: CheckInData; weather?: WeatherInfo | null };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const { profile, checkIn, weather } = body;
  if (!profile || !checkIn) {
    return NextResponse.json(
      { error: "Both profile and checkIn data are required." },
      { status: 400 }
    );
  }

  const weatherLine = weather
    ? `- Local Weather: ${weather.tempC}C, ${weather.condition}`
    : "- Local Weather: Not provided";

  const prompt = [
    "You are Moody Athlete, a friendly, supportive, expert personal trainer.",
    "Generate a personalized workout plan tailored strictly to the user's profile, mood, energy level, time, location, equipment, weather, and pain exclusions.",
    "Avoid any exercises that load or aggravate the user's reported pain areas.",
    "",
    "User Profile:",
    `- Age: ${profile.age}`,
    `- Weight: ${profile.weight} kg`,
    `- Height: ${profile.height} cm`,
    `- Gender: ${profile.gender}`,
    `- Experience Level: ${profile.level}`,
    `- Primary Goal: ${profile.goal}`,
    "",
    "Today's Check-in:",
    `- Mood: ${checkIn.mood}${checkIn.moodNote ? " (" + checkIn.moodNote + ")" : ""}`,
    `- Energy Level: ${checkIn.energy}/5`,
    `- Available Time: ${checkIn.duration} minutes`,
    `- Location: ${checkIn.location}`,
    `- Equipment: ${checkIn.location === "Home" ? (checkIn.equipment.join(", ") || "Bodyweight only") : checkIn.location}`,
    `- Areas Hurting / Exclusions: ${checkIn.pains.join(", ") || "None"}${checkIn.painNote ? " (" + checkIn.painNote + ")" : ""}`,
    weatherLine,
    "",
    "Return ONLY valid JSON (no markdown fences) matching this exact schema:",
    JSON.stringify({
      title: "Energetic workout title",
      summary: "One crisp motivating sentence summarizing the session",
      estimatedCalories: 280,
      durationMinutes: checkIn.duration,
      intensity: "Moderate",
      targetMuscles: ["Legs", "Core", "Upper Back"],
      whyItFits: "Short explanation of why this fits today's mood, energy, weather, and exclusions",
      funFact: "One motivating science or calorie fun fact",
      sections: [
        {
          title: "Warm-up",
          exercises: [
            {
              name: "Exercise name",
              sets: 1,
              reps: "60 sec",
              rest: "15 sec",
              muscles: "Primary muscles",
              instructions: "Detailed 3-4 sentence step-by-step form cue: starting position, movement execution, breathing, and tempo.",
              commonMistake: "One clear mistake to watch out for.",
              youtubeQuery: "how to do exercise name proper form"
            }
          ]
        }
      ]
    }),
    "Include 3 sections: Warm-up, Main Workout, and Cool-down."
  ].join("\n");

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      return NextResponse.json(
        { error: `Gemini API error (${response.status}): ${errText.slice(0, 300)}` },
        { status: 502 }
      );
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawText) {
      return NextResponse.json(
        { error: "Gemini returned an empty response. Please try again." },
        { status: 502 }
      );
    }

    const cleaned = rawText.replace(/^```json\s*/i, "").replace(/\s*```$/, "").trim();
    const parsed = JSON.parse(cleaned);

    return NextResponse.json({
      id: `workout-${Date.now()}`,
      createdAt: new Date().toISOString(),
      mood: checkIn.mood,
      location: checkIn.location,
      ...parsed,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error calling Gemini API.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
