# Moody Athlete 2.1 — Mood-Based AI Workout Generator & Live Voice Coach

A light, Strava-inspired athletic web app powered by **Google Gemini (`gemini-3.5-flash-lite`)**, **ElevenLabs TTS**, **Web Speech API**, and **Open-Meteo live weather**.

## What's New in 2.1
- **Per-Exercise `Live Voice Coach` Button:** Every exercise card has a dedicated button that opens the coach drawer and immediately talks you through that specific movement.
- **Per-Exercise `Swap Exercise` Button:** Don't like an exercise? Tap **Swap** and Gemini generates a fresh replacement matching your muscles, equipment, and pain exclusions.
- **Intuitive Conversation UI:** Large **Tap to Speak** button, optional **Hands-Free Mode** (auto-listens after the coach finishes speaking), and a quick text input for noisy gyms.
- **Celebratory Praise:** The coach enthusiastically praises you when you finish an exercise and gives a personalized spoken congratulations when you complete the whole workout.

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
   - `ELEVENLABS_VOICE_ID` = your ElevenLabs voice ID
   - `ELEVENLABS_MODEL_ID` = `eleven_flash_v2_5`
4. Trigger a **Redeploy** after adding or updating variables.
