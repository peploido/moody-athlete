import { NextRequest, NextResponse } from "next/server";
import type { Exercise, UserProfile, WeatherInfo } from "@/types/workout";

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
    message?: string;
    currentExercise?: Exercise | null;
    completedCount?: number;
    totalExercises?: number;
    profile?: UserProfile;
    weather?: WeatherInfo | null;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const userMessage = (body.message || "").trim();
  if (!userMessage) {
    return NextResponse.json({ error: "Message is required." }, { status: 400 });
  }

  const ex = body.currentExercise;
  const exerciseContext = ex
    ? `Current exercise: ${ex.name} (${ex.sets} sets x ${ex.reps}, rest ${ex.rest}). Muscles: ${ex.muscles}. Key tip: ${ex.commonMistake}`
    : "No active exercise selected.";

  const weatherContext = body.weather
    ? `Local weather: ${body.weather.tempC}C, ${body.weather.condition}.`
    : "Local weather: unknown.";

  const prompt = [
    "You are Moody Athlete, an upbeat, concise, human-sounding live voice coach.",
    "Respond in 1 to 2 short natural spoken sentences (no markdown, no emojis, no bullet lists).",
    `Progress: ${body.completedCount ?? 0} of ${body.totalExercises ?? 0} exercises done.`,
    exerciseContext,
    weatherContext,
    `User profile: ${body.profile?.level || "Intermediate"}, goal: ${body.profile?.goal || "fitness"}.`,
    "",
    `User just said: "${userMessage}"`,
    "",
    "Return ONLY valid JSON matching:",
    JSON.stringify({
      reply: "Short spoken coaching reply.",
      action: "none",
    }),
    'Allowed values for "action": "none", "next_exercise", "skip_exercise", "start_timer_30", "start_timer_60".',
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

    return NextResponse.json({
      reply: parsed.reply || "Got it! Keep moving at your own pace.",
      action: parsed.action || "none",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Voice coach error.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
