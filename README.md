# Moody Athlete — Mood-Based AI Workout Generator

A light, Strava-inspired athletic web app that builds personalized workouts based on your mood, energy level, available time, location, equipment, and any aches or pains.

## Features
- **Friendly Welcome & First-Time Onboarding:** Sets up your profile (age, weight, height, gender, experience level, and fitness goal) and saves it in `localStorage`.
- **Today's Check-in Generator:** Select how you feel, energy level (1–5), duration, location (Gym / Home / Outdoors), Home equipment (chips + custom), and anything hurting today.
- **Gemini AI Integration:** Server-side Next.js API route (`/api/generate-workout`) calling Google Gemini (`gemini-3.5-flash-lite` by default) to return structured JSON with Warm-up, Main Workout, Cool-down, estimated calories, *Why this fits you today*, and a *Fun Fact*.
- **Detailed Instructions & YouTube Links:** Every exercise includes step-by-step form guidance, a common mistake warning, and a direct YouTube tutorial search link.
- **Workout History:** Completed workouts are saved locally with summary stats (workouts completed, total minutes, total estimated kcal).

## Local Setup
1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and add your Gemini API key from Google AI Studio:
   ```bash
   cp .env.example .env.local
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```

## Deploying to Vercel
1. Push this repository to GitHub.
2. Import the repository into Vercel.
3. Go to **Settings -> Environment Variables** and add:
   - `GEMINI_API_KEY` = your Google AI Studio API key
   - `GEMINI_MODEL` = `gemini-3.5-flash-lite`
4. **Important:** After adding or updating Environment Variables in Vercel, trigger a **Redeploy** so the serverless API route picks them up.
