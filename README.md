# Moody Athlete 2.0 — Mood-Based AI Workout Generator & Live Voice Coach

A light, Strava-inspired athletic web app powered by **Google Gemini (`gemini-3.5-flash-lite`)**, **ElevenLabs TTS**, **Web Speech API**, and **Open-Meteo live weather**.

## Features
- **Friendly Welcome & Onboarding:** Sets up your athlete profile (age, weight, height, gender, experience level, and fitness goal) saved in `localStorage`.
- **Today's Check-in Generator:** Mood, energy level (1–5), duration, location (Gym / Home / Outdoors), Home equipment (chips + custom), pain exclusions, and live local weather via **Open-Meteo** (no API key needed).
- **Detailed Exercises & YouTube Links:** Every exercise includes step-by-step form cues, a common mistake warning, and a targeted YouTube tutorial search link.
- **Live Voice Coach (Hands-Free):**
  - Speak commands using the browser's **Web Speech API** (e.g., *"Next exercise"*, *"Skip, my knee hurts"*, *"Form tip"*, *"30s rest"*, *"Check progress"*).
  - Powered by `/api/voice-coach` (Gemini `gemini-3.5-flash-lite`) which fuses your active workout, profile, pain exclusions, and live weather.
  - Natural human speech via `/api/tts` (**ElevenLabs** using `ELEVENLABS_VOICE_ID` and `ELEVENLABS_MODEL_ID`), with an automatic, transparent fallback to browser speech if ElevenLabs is not configured or hits quota limits.
- **Workout History:** Tracks completed workouts, total minutes, and estimated calories in `localStorage`.

## Local Setup
1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in your keys:
   ```bash
   cp .env.example .env.local
   ```
3. Run the dev server:
   ```bash
   npm run dev
   ```

## Deploying to Vercel
1. Push this repository to GitHub (never commit `.env.local`!).
2. Import the repository into **Vercel**.
3. Go to **Settings -> Environment Variables** and add:
   - `GEMINI_API_KEY` = your Google AI Studio API key
   - `GEMINI_MODEL` = `gemini-3.5-flash-lite`
   - `ELEVENLABS_API_KEY` = your ElevenLabs API key
   - `ELEVENLABS_VOICE_ID` = `g7LVvkPWALzPxOQbF6OE`
   - `ELEVENLABS_MODEL_ID` = `eleven_multilingual_v2`
4. **Important:** After adding or updating Environment Variables in Vercel, trigger a **Redeploy** so the serverless API routes pick them up.
