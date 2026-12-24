import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Moody Athlete — Mood-Based AI Workout & Voice Coach",
  description:
    "Personalized workouts built around how you feel, with a live ElevenLabs + Gemini voice coach, exercise swapping, and real-time Open-Meteo weather context.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#FAFAFA] text-zinc-900">{children}</body>
    </html>
  );
}
