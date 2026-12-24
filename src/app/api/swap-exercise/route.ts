import { NextRequest, NextResponse } from "next/server";
import type { CheckInData, Exercise, UserProfile } from "@/types/workout";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

  if (!apiKey) {
    return NextResponse.json(
      { error: "Missing GEMINI_API_KEY environment variable." },
      { status: 500 }
    );
  }

  let body: {
    exercise?: Exercise;
    sectionTitle?: string;
    profile?: UserProfile;
    checkIn?: CheckInData;
    existingNames?: string[];
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const { exercise, sectionTitle, profile, checkIn, existingNames } = body;
  if (!exercise) {
    return NextResponse.json({ error: "Current exercise is required." }, { status: 400 });
  }

  const prompt = [
    "You are Moody Athlete, a friendly expert personal trainer.",
    `The user does not like "${exercise.name}" and wants ONE fresh alternative exercise for the "${sectionTitle || "Main Workout"}" section.`,
    `Target similar muscles (${exercise.muscles}) and difficulty (${profile?.level || "Intermediate"}).`,
    `Location: ${checkIn?.location || "Home"}.`,
    `Available equipment: ${checkIn?.location === "Home" ? (checkIn?.equipment?.join(", ") || "Bodyweight only") : (checkIn?.location || "Gym")}.`,
    `Areas hurting / strictly avoid: ${checkIn?.pains?.join(", ") || "None"}${checkIn?.painNote ? " (" + checkIn.painNote + ")" : ""}.`,
    `Do NOT repeat any of these exercises: ${(existingNames || []).join(", ")}.`,
    "",
    "Return ONLY valid JSON (no markdown fences) matching this exact schema:",
    JSON.stringify({
      name: "New alternative exercise name",
      sets: exercise.sets,
      reps: exercise.reps,
      rest: exercise.rest,
      muscles: exercise.muscles,
      instructions: "Detailed 3-4 sentence step-by-step form cue: starting position, movement execution, breathing, and tempo.",
      commonMistake: "One clear mistake to watch out for.",
      youtubeQuery: "how to do new exercise name proper form"
    }),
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
          temperature: 0.85,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      return NextResponse.json(
        { error: `Gemini API error (${response.status}): ${errText.slice(0, 250)}` },
        { status: 502 }
      );
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return NextResponse.json({ error: "Empty response from Gemini." }, { status: 502 });
    }

    const cleaned = rawText.replace(/^```json\s*/i, "").replace(/\s*```$/, "").trim();
    const parsed = JSON.parse(cleaned);
    return NextResponse.json({ exercise: parsed });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to swap exercise.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
