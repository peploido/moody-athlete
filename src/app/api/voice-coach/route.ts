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
    mode?: "chat" | "intro" | "workout_complete";
    currentExercise?: Exercise | null;
    completedCount?: number;
    totalExercises?: number;
    profile?: UserProfile;
    weather?: WeatherInfo | null;
    workoutTitle?: string;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const mode = body.mode || "chat";
  const ex = body.currentExercise;
  const exerciseContext = ex
    ? `Current exercise: ${ex.name} (${ex.sets} sets x ${ex.reps}, rest ${ex.rest}). Muscles: ${ex.muscles}. Instructions: ${ex.instructions}. Common mistake: ${ex.commonMistake}`
    : "No active exercise selected.";

  const weatherContext = body.weather
    ? `Local weather: ${body.weather.tempC}C, ${body.weather.condition}.`
    : "Local weather: unknown.";

  let taskLine = "";
  if (mode === "intro") {
    taskLine =
      "Task: Warmly introduce the current exercise in 2-3 short spoken sentences. Explain how to start it, how many sets and reps to do, and one quick form tip to keep in mind. Set action to 'none'.";
  } else if (mode === "workout_complete") {
    taskLine = `Task: The user just finished their entire workout ("${body.workoutTitle || "Moody Athlete session"}")! Give them an enthusiastic, warm, genuinely proud 2-3 sentence spoken congratulations celebrating their consistency and effort. Set action to 'none'.`;
  } else {
    taskLine = [
      `User just said: "${(body.message || "").trim()}"`,
      "Guidelines:",
      "- If the user says they don't understand the exercise, explain it simply in 2-3 short sentences using an easy everyday analogy.",
      "- If the user says something hurts (back, knees, etc.), be empathetic, suggest a gentler modification or skipping it, and set action to 'skip_exercise' if they want to skip.",
      "- If the user says they finished the exercise / 'done' / 'what's next', PRAISE THEM warmly first (e.g., 'Awesome job crushing that set!'), then encourage moving on and set action to 'next_exercise'.",
      "- If the user asks for a rest timer, set action to 'start_timer_30' or 'start_timer_60'.",
    ].join("\n");
  }

  const prompt = [
    "You are Moody Athlete, an upbeat, warm, supportive, human-sounding live voice coach.",
    "Respond strictly in natural spoken English (no markdown, no emojis, no bullet lists, max 2-3 short sentences).",
    `Progress: ${body.completedCount ?? 0} of ${body.totalExercises ?? 0} exercises completed.`,
    exerciseContext,
    weatherContext,
    `User profile: ${body.profile?.level || "Intermediate"}, goal: ${body.profile?.goal || "fitness"}.`,
    "",
    taskLine,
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
          temperature: 0.75,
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
      reply: parsed.reply || "Awesome work! Keep moving at your own pace.",
      action: parsed.action || "none",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Voice coach error.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
