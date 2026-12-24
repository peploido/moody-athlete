"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  CloudSun,
  Dumbbell,
  ExternalLink,
  Flame,
  Heart,
  History,
  Home,
  Loader2,
  Mic,
  MicOff,
  RefreshCw,
  Send,
  Sparkles,
  Timer,
  Trees,
  Trophy,
  User,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";
import type {
  CheckInData,
  CoachAction,
  CoachMessage,
  Exercise,
  ExperienceLevel,
  Gender,
  GoalType,
  SavedWorkout,
  UserProfile,
  WeatherInfo,
  WorkoutPlan,
} from "@/types/workout";

const PROFILE_KEY = "moody_athlete_profile_v1";
const HISTORY_KEY = "moody_athlete_history_v1";

const GOALS: GoalType[] = [
  "Lose weight",
  "Build muscle",
  "Improve fitness & endurance",
  "Mobility, healthy back & stress relief",
  "Stay active & build consistency",
];

const LEVELS: ExperienceLevel[] = ["Beginner", "Intermediate", "Advanced"];

const MOODS = [
  { id: "Energized", emoji: "⚡" },
  { id: "Great", emoji: "😊" },
  { id: "Stressed", emoji: "😮‍💨" },
  { id: "Tired", emoji: "😴" },
  { id: "Unmotivated", emoji: "🫠" },
  { id: "Anxious", emoji: "😬" },
];

const HOME_EQUIPMENT = [
  "No equipment",
  "Dumbbells",
  "Resistance bands",
  "Yoga mat",
  "Kettlebell",
  "Pull-up bar",
];

const PAIN_OPTIONS = [
  "Nothing",
  "Lower back",
  "Knees",
  "Shoulders",
  "Wrists",
  "Neck",
];

const DEFAULT_PROFILE: UserProfile = {
  age: 32,
  weight: 68,
  height: 170,
  gender: "Female",
  level: "Intermediate",
  goal: "Improve fitness & endurance",
};

const DEFAULT_CHECKIN: CheckInData = {
  mood: "Great",
  moodNote: "",
  energy: 3,
  duration: 30,
  location: "Home",
  equipment: ["Yoga mat", "Dumbbells"],
  pains: ["Nothing"],
  painNote: "",
};

type ViewState = "welcome" | "onboarding" | "checkin" | "workout" | "history" | "profile";

interface FlatExercise {
  key: string;
  sectionIndex: number;
  exerciseIndex: number;
  sectionTitle: string;
  exercise: Exercise;
}

function mapWeatherCode(code: number): { condition: string; isRainy: boolean } {
  if (code === 0) return { condition: "Clear sky", isRainy: false };
  if (code <= 3) return { condition: "Partly cloudy", isRainy: false };
  if (code <= 48) return { condition: "Foggy", isRainy: false };
  if (code <= 67) return { condition: "Rainy", isRainy: true };
  if (code <= 77) return { condition: "Snowy", isRainy: true };
  if (code <= 82) return { condition: "Rain showers", isRainy: true };
  return { condition: "Thunderstorm", isRainy: true };
}

export default function MoodyAthleteApp() {
  const [mounted, setMounted] = useState(false);
  const [view, setView] = useState<ViewState>("welcome");
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [checkIn, setCheckIn] = useState<CheckInData>(DEFAULT_CHECKIN);
  const [customEquipment, setCustomEquipment] = useState("");
  const [weather, setWeather] = useState<WeatherInfo | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);

  const [workout, setWorkout] = useState<WorkoutPlan | null>(null);
  const [completedMap, setCompletedMap] = useState<Record<string, boolean>>({});
  const [expandedMap, setExpandedMap] = useState<Record<string, boolean>>({});
  const [activeKey, setActiveKey] = useState<string>("0-0");
  const [swappingKey, setSwappingKey] = useState<string | null>(null);
  const [history, setHistory] = useState<SavedWorkout[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [celebrationMsg, setCelebrationMsg] = useState<string | null>(null);

  // Voice Coach state
  const [coachOpen, setCoachOpen] = useState(false);
  const [handsFree, setHandsFree] = useState(false);
  const [listening, setListening] = useState(false);
  const [coachThinking, setCoachThinking] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [muted, setMuted] = useState(false);
  const [voiceEngine, setVoiceEngine] = useState<"ElevenLabs" | "Browser fallback">("ElevenLabs");
  const [ttsNotice, setTtsNotice] = useState<string | null>(null);
  const [coachInput, setCoachInput] = useState("");
  const [messages, setMessages] = useState<CoachMessage[]>([
    {
      id: "init",
      role: "coach",
      text: "Hey! Tap Live Voice Coach on any exercise and I'll walk you through it. You can also talk to me anytime!",
    },
  ]);
  const [restSeconds, setRestSeconds] = useState<number>(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recognitionRef = useRef<unknown>(null);
  const handsFreeRef = useRef(false);
  const mutedRef = useRef(false);

  useEffect(() => {
    handsFreeRef.current = handsFree;
  }, [handsFree]);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    setMounted(true);
    try {
      const savedProfile = localStorage.getItem(PROFILE_KEY);
      if (savedProfile) {
        setProfile(JSON.parse(savedProfile));
        setView("checkin");
      }
      const savedHistory = localStorage.getItem(HISTORY_KEY);
      if (savedHistory) {
        setHistory(JSON.parse(savedHistory));
      }
    } catch {
      // ignore localStorage read errors
    }
  }, []);

  useEffect(() => {
    if (restSeconds <= 0) return;
    const id = window.setInterval(() => {
      setRestSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [restSeconds]);

  const flatExercises: FlatExercise[] = workout
    ? workout.sections.flatMap((section, sIdx) =>
        section.exercises.map((exercise, eIdx) => ({
          key: `${sIdx}-${eIdx}`,
          sectionIndex: sIdx,
          exerciseIndex: eIdx,
          sectionTitle: section.title,
          exercise,
        }))
      )
    : [];

  const totalExercises = flatExercises.length;
  const completedCount = Object.values(completedMap).filter(Boolean).length;
  const progressPct = totalExercises > 0 ? Math.round((completedCount / totalExercises) * 100) : 0;

  const currentFlat = flatExercises.find((f) => f.key === activeKey) || flatExercises[0] || null;

  const saveProfile = (next: UserProfile) => {
    setProfile(next);
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const fetchWeather = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      return;
    }
    setWeatherLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code`
          );
          const data = await res.json();
          const tempC = Math.round(data?.current?.temperature_2m ?? 20);
          const code = Number(data?.current?.weather_code ?? 0);
          const mapped = mapWeatherCode(code);
          setWeather({ tempC, ...mapped });
        } catch {
          // silent weather fail
        } finally {
          setWeatherLoading(false);
        }
      },
      () => {
        setWeatherLoading(false);
      }
    );
  };

  const toggleEquipment = (item: string) => {
    setCheckIn((prev) => {
      if (item === "No equipment") {
        return { ...prev, equipment: ["No equipment"] };
      }
      const withoutNone = prev.equipment.filter((x) => x !== "No equipment");
      const exists = withoutNone.includes(item);
      return {
        ...prev,
        equipment: exists
          ? withoutNone.filter((x) => x !== item)
          : [...withoutNone, item],
      };
    });
  };

  const addCustomEquipment = () => {
    const trimmed = customEquipment.trim();
    if (!trimmed) return;
    setCheckIn((prev) => ({
      ...prev,
      equipment: [
        ...prev.equipment.filter((x) => x !== "No equipment" && x !== trimmed),
        trimmed,
      ],
    }));
    setCustomEquipment("");
  };

  const togglePain = (item: string) => {
    setCheckIn((prev) => {
      if (item === "Nothing") {
        return { ...prev, pains: ["Nothing"] };
      }
      const withoutNothing = prev.pains.filter((x) => x !== "Nothing");
      const exists = withoutNothing.includes(item);
      const next = exists
        ? withoutNothing.filter((x) => x !== item)
        : [...withoutNothing, item];
      return { ...prev, pains: next.length ? next : ["Nothing"] };
    });
  };

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    setCelebrationMsg(null);
    try {
      const res = await fetch("/api/generate-workout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile, checkIn, weather }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Failed to generate workout.");
        setLoading(false);
        return;
      }
      setWorkout(data);
      setCompletedMap({});
      setExpandedMap({ "0-0": true });
      setActiveKey("0-0");
      setRestSeconds(0);
      setCoachOpen(false);
      setView("workout");
    } catch {
      setError("Network error while calling /api/generate-workout.");
    } finally {
      setLoading(false);
    }
  };

  const handleSwapExercise = async (item: FlatExercise) => {
    if (!workout) return;
    setSwappingKey(item.key);
    setError(null);
    try {
      const existingNames = flatExercises.map((f) => f.exercise.name);
      const res = await fetch("/api/swap-exercise", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          exercise: item.exercise,
          sectionTitle: item.sectionTitle,
          profile,
          checkIn,
          existingNames,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.exercise) {
        setError(data?.error || "Could not swap exercise.");
        return;
      }

      const nextSections = workout.sections.map((sec, sIdx) => {
        if (sIdx !== item.sectionIndex) return sec;
        return {
          ...sec,
          exercises: sec.exercises.map((ex, eIdx) =>
            eIdx === item.exerciseIndex ? data.exercise : ex
          ),
        };
      });
      setWorkout({ ...workout, sections: nextSections });
      setCompletedMap((prev) => ({ ...prev, [item.key]: false }));
      setExpandedMap((prev) => ({ ...prev, [item.key]: true }));
    } catch {
      setError("Network error while swapping exercise.");
    } finally {
      setSwappingKey(null);
    }
  };

  const startMic = () => {
    if (typeof window === "undefined") return;
    const win = window as unknown as Record<string, unknown>;
    const SpeechRec = (win.SpeechRecognition || win.webkitSpeechRecognition) as
      | (new () => {
          lang: string;
          interimResults: boolean;
          onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
          onend: () => void;
          onerror: () => void;
          start: () => void;
          stop: () => void;
        })
      | undefined;

    if (!SpeechRec) {
      setTtsNotice("Speech recognition is not supported in this browser. Type your message below instead.");
      return;
    }

    if (audioRef.current) {
      audioRef.current.pause();
      setSpeaking(false);
    }

    const recognition = new SpeechRec();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      if (transcript) {
        sendCoachCommand(transcript);
      }
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  };

  const toggleMic = () => {
    if (listening && recognitionRef.current) {
      (recognitionRef.current as { stop: () => void }).stop();
      setListening(false);
      return;
    }
    startMic();
  };

  const maybeAutoListen = () => {
    if (handsFreeRef.current && coachOpen) {
      window.setTimeout(() => {
        startMic();
      }, 350);
    }
  };

  const speakText = async (text: string) => {
    if (mutedRef.current || !text) {
      maybeAutoListen();
      return;
    }
    setTtsNotice(null);

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }

    try {
      setSpeaking(true);
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });

      if (res.ok) {
        setVoiceEngine("ElevenLabs");
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audioRef.current = audio;
        audio.onended = () => {
          setSpeaking(false);
          URL.revokeObjectURL(url);
          maybeAutoListen();
        };
        audio.onerror = () => {
          setSpeaking(false);
          URL.revokeObjectURL(url);
          maybeAutoListen();
        };
        await audio.play();
        return;
      }

      const errData = await res.json().catch(() => null);
      setVoiceEngine("Browser fallback");
      setTtsNotice(
        errData?.error || "ElevenLabs unavailable — using browser voice fallback."
      );
    } catch {
      setVoiceEngine("Browser fallback");
      setTtsNotice("Network error calling /api/tts — using browser voice fallback.");
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "en-US";
      utter.onend = () => {
        setSpeaking(false);
        maybeAutoListen();
      };
      utter.onerror = () => {
        setSpeaking(false);
        maybeAutoListen();
      };
      window.speechSynthesis.speak(utter);
    } else {
      setSpeaking(false);
      maybeAutoListen();
    }
  };

  const openCoachForExercise = async (item: FlatExercise) => {
    setActiveKey(item.key);
    setExpandedMap((prev) => ({ ...prev, [item.key]: true }));
    setCoachOpen(true);
    setCoachThinking(true);

    try {
      const res = await fetch("/api/voice-coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "intro",
          currentExercise: item.exercise,
          completedCount,
          totalExercises,
          profile,
          weather,
        }),
      });
      const data = await res.json();
      const reply = res.ok && data?.reply
        ? data.reply
        : `Let's do ${item.exercise.name}: ${item.exercise.sets} sets of ${item.exercise.reps}. Take your time and focus on smooth form.`;
      setMessages((prev) => [
        ...prev.slice(-6),
        { id: `c-${Date.now()}`, role: "coach", text: reply },
      ]);
      await speakText(reply);
    } catch {
      const fallback = `Let's tackle ${item.exercise.name}. Aim for ${item.exercise.sets} sets of ${item.exercise.reps}.`;
      setMessages((prev) => [
        ...prev.slice(-6),
        { id: `c-${Date.now()}`, role: "coach", text: fallback },
      ]);
      await speakText(fallback);
    } finally {
      setCoachThinking(false);
    }
  };

  const applyCoachAction = (action: CoachAction) => {
    if (!flatExercises.length) return;
    const idx = flatExercises.findIndex((f) => f.key === activeKey);
    if (action === "next_exercise" || action === "skip_exercise") {
      if (action === "next_exercise" && activeKey) {
        setCompletedMap((prev) => ({ ...prev, [activeKey]: true }));
      }
      const next = flatExercises[Math.min(idx + 1, flatExercises.length - 1)];
      if (next) {
        setActiveKey(next.key);
        setExpandedMap((prev) => ({ ...prev, [next.key]: true }));
      }
    } else if (action === "start_timer_30") {
      setRestSeconds(30);
    } else if (action === "start_timer_60") {
      setRestSeconds(60);
    }
  };

  const sendCoachCommand = async (text: string) => {
    const clean = text.trim();
    if (!clean) return;

    setMessages((prev) => [
      ...prev.slice(-6),
      { id: `u-${Date.now()}`, role: "user", text: clean },
    ]);
    setCoachThinking(true);

    try {
      const res = await fetch("/api/voice-coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "chat",
          message: clean,
          currentExercise: currentFlat?.exercise || null,
          completedCount,
          totalExercises,
          profile,
          weather,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const errMsg = data?.error || "Voice coach request failed.";
        setMessages((prev) => [
          ...prev.slice(-6),
          { id: `c-${Date.now()}`, role: "coach", text: errMsg },
        ]);
        return;
      }

      const reply = data.reply || "Awesome job! Keep going, you've got this!";
      if (data.action) {
        applyCoachAction(data.action as CoachAction);
      }
      setMessages((prev) => [
        ...prev.slice(-6),
        { id: `c-${Date.now()}`, role: "coach", text: reply },
      ]);
      await speakText(reply);
    } catch {
      setMessages((prev) => [
        ...prev.slice(-6),
        {
          id: `c-${Date.now()}`,
          role: "coach",
          text: "Network error reaching /api/voice-coach.",
        },
      ]);
    } finally {
      setCoachThinking(false);
    }
  };

  const handleSaveWorkout = async () => {
    if (!workout) return;
    const saved: SavedWorkout = {
      ...workout,
      completedAt: new Date().toISOString(),
      completedExercises: completedCount,
      totalExercises,
    };
    const nextHistory = [saved, ...history];
    setHistory(nextHistory);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(nextHistory));
    } catch {
      // ignore
    }

    setView("history");
    setCoachOpen(false);

    try {
      const res = await fetch("/api/voice-coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "workout_complete",
          workoutTitle: workout.title,
          completedCount,
          totalExercises,
          profile,
          weather,
        }),
      });
      const data = await res.json();
      const praise =
        res.ok && data?.reply
          ? data.reply
          : `You crushed ${workout.title}! Showing up today is what builds real strength—be proud of yourself.`;
      setCelebrationMsg(praise);
      await speakText(praise);
    } catch {
      const fallbackPraise = `Amazing job finishing ${workout.title}! You showed up and got it done.`;
      setCelebrationMsg(fallbackPraise);
      await speakText(fallbackPraise);
    }
  };

  const totalWorkouts = history.length;
  const totalMinutes = history.reduce((sum, w) => sum + (w.durationMinutes || 0), 0);
  const totalCalories = history.reduce((sum, w) => sum + (w.estimatedCalories || 0), 0);

  if (!mounted) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] pb-40 text-zinc-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 border-b border-zinc-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
          <button
            onClick={() => setView("welcome")}
            className="flex items-center gap-2 text-left"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FC4C02] text-white shadow-sm">
              <Activity className="h-5 w-5" />
            </span>
            <div>
              <span className="block text-base font-extrabold tracking-tight text-zinc-900">
                Moody Athlete
              </span>
              <span className="block text-[11px] font-medium text-zinc-500">
                AI Workouts &amp; Live Voice Coach
              </span>
            </div>
          </button>

          {view !== "welcome" && view !== "onboarding" && (
            <nav className="flex items-center gap-1 rounded-full bg-zinc-100 p-1">
              {[
                { id: "checkin" as ViewState, label: "Today", icon: Zap },
                { id: "history" as ViewState, label: "History", icon: History },
                { id: "profile" as ViewState, label: "Profile", icon: User },
              ].map((item) => {
                const Icon = item.icon;
                const active = view === item.id || (view === "workout" && item.id === "checkin");
                return (
                  <button
                    key={item.id}
                    onClick={() => setView(item.id)}
                    className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "bg-white text-[#FC4C02] shadow-sm"
                        : "text-zinc-600 hover:text-zinc-900"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8">
        {/* WELCOME SCREEN */}
        {view === "welcome" && (
          <div className="mx-auto max-w-xl rounded-3xl border border-zinc-200 bg-white p-8 text-center shadow-sm sm:p-10">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF3EE] px-3 py-1 text-xs font-semibold text-[#FC4C02]">
              <Sparkles className="h-3.5 w-3.5" />
              Mood-first AI coach + ElevenLabs voice
            </span>
            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-zinc-900 sm:text-4xl">
              Hey! I&apos;m Moody Athlete.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-zinc-600">
              Tell me how you feel, how much energy you&apos;ve got, and what&apos;s aching
              today — I&apos;ll build your workout, swap any exercise you don&apos;t like,
              and coach you live with natural voice feedback.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2 text-xs font-medium text-zinc-700">
              {[
                "Gemini 3.5 Flash-Lite",
                "ElevenLabs Voice Coach",
                "One-tap Exercise Swap",
                "Live Open-Meteo Weather",
              ].map((pill) => (
                <span
                  key={pill}
                  className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1.5"
                >
                  {pill}
                </span>
              ))}
            </div>
            <button
              onClick={() => setView("onboarding")}
              className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#FC4C02] px-6 py-4 text-sm font-bold text-white shadow-sm transition hover:bg-[#e54502] sm:w-auto"
            >
              Let&apos;s get started
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* ONBOARDING / PROFILE */}
        {(view === "onboarding" || view === "profile") && (
          <div className="mx-auto max-w-xl rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-2xl font-extrabold tracking-tight text-zinc-900">
              {view === "onboarding" ? "Set up your athlete profile" : "Your Athlete Profile"}
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              Saved locally in your browser so we can estimate calories and calibrate intensity.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  Age
                </span>
                <input
                  type="number"
                  value={profile.age}
                  onChange={(e) => setProfile({ ...profile, age: Number(e.target.value) })}
                  className="mt-1.5 w-full rounded-xl border border-zinc-200 px-3 py-2.5 text-sm font-semibold focus:border-[#FC4C02] focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  Weight (kg)
                </span>
                <input
                  type="number"
                  value={profile.weight}
                  onChange={(e) => setProfile({ ...profile, weight: Number(e.target.value) })}
                  className="mt-1.5 w-full rounded-xl border border-zinc-200 px-3 py-2.5 text-sm font-semibold focus:border-[#FC4C02] focus:outline-none"
                />
              </label>
              <label className="col-span-2 block sm:col-span-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  Height (cm)
                </span>
                <input
                  type="number"
                  value={profile.height}
                  onChange={(e) => setProfile({ ...profile, height: Number(e.target.value) })}
                  className="mt-1.5 w-full rounded-xl border border-zinc-200 px-3 py-2.5 text-sm font-semibold focus:border-[#FC4C02] focus:outline-none"
                />
              </label>
            </div>

            <div className="mt-5">
              <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                Gender
              </span>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(["Female", "Male", "Non-binary", "Prefer not to say"] as Gender[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setProfile({ ...profile, gender: g })}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      profile.gender === g
                        ? "border-[#FC4C02] bg-[#FFF3EE] text-[#FC4C02]"
                        : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5">
              <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                Experience Level
              </span>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {LEVELS.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setProfile({ ...profile, level: lvl })}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                      profile.level === lvl
                        ? "border-[#FC4C02] bg-[#FFF3EE] text-[#FC4C02]"
                        : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5">
              <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                Primary Goal
              </span>
              <div className="mt-2 flex flex-col gap-2">
                {GOALS.map((goal) => (
                  <button
                    key={goal}
                    type="button"
                    onClick={() => setProfile({ ...profile, goal })}
                    className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-semibold transition ${
                      profile.goal === goal
                        ? "border-[#FC4C02] bg-[#FFF3EE] text-[#FC4C02]"
                        : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                    }`}
                  >
                    <span>{goal}</span>
                    {profile.goal === goal && <Check className="h-4 w-4" />}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={() => {
                saveProfile(profile);
                setView("checkin");
              }}
              className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#FC4C02] px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#e54502]"
            >
              {view === "onboarding" ? "Save & Start Check-in" : "Save Profile Changes"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* TODAY'S CHECK-IN */}
        {view === "checkin" && (
          <div className="space-y-6">
            <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-extrabold tracking-tight text-zinc-900">
                    Today&apos;s Check-in
                  </h2>
                  <p className="mt-1 text-sm text-zinc-500">
                    Goal: <span className="font-semibold text-zinc-800">{profile.goal}</span> · Level:{" "}
                    <span className="font-semibold text-zinc-800">{profile.level}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={fetchWeather}
                  className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100"
                >
                  <CloudSun className="h-3.5 w-3.5 text-[#FC4C02]" />
                  {weatherLoading
                    ? "Checking..."
                    : weather
                    ? `${weather.tempC}°C · ${weather.condition}`
                    : "Check local weather"}
                </button>
              </div>

              {/* Mood */}
              <div className="mt-6">
                <label className="text-xs font-bold uppercase tracking-wide text-zinc-500">
                  How are you feeling today?
                </label>
                <div className="mt-2.5 grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {MOODS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setCheckIn({ ...checkIn, mood: m.id })}
                      className={`flex flex-col items-center gap-1 rounded-2xl border p-3 text-xs font-semibold transition ${
                        checkIn.mood === m.id
                          ? "border-[#FC4C02] bg-[#FFF3EE] text-[#FC4C02]"
                          : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                      }`}
                    >
                      <span className="text-xl">{m.emoji}</span>
                      <span>{m.id}</span>
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  placeholder="Anything else on your mind? (optional)"
                  value={checkIn.moodNote}
                  onChange={(e) => setCheckIn({ ...checkIn, moodNote: e.target.value })}
                  className="mt-3 w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm focus:border-[#FC4C02] focus:outline-none"
                />
              </div>

              {/* Energy & Time */}
              <div className="mt-6 grid gap-6 sm:grid-cols-2">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wide text-zinc-500">
                      Energy Level
                    </span>
                    <span className="text-sm font-extrabold text-[#FC4C02]">
                      {checkIn.energy} / 5
                    </span>
                  </div>
                  <div className="mt-2.5 grid grid-cols-5 gap-2">
                    {[1, 2, 3, 4, 5].map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setCheckIn({ ...checkIn, energy: lvl })}
                        className={`rounded-xl border py-2.5 text-sm font-bold transition ${
                          checkIn.energy === lvl
                            ? "border-[#FC4C02] bg-[#FC4C02] text-white"
                            : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-xs font-bold uppercase tracking-wide text-zinc-500">
                    Time Available (min)
                  </span>
                  <div className="mt-2.5 grid grid-cols-5 gap-2">
                    {[15, 20, 30, 45, 60].map((min) => (
                      <button
                        key={min}
                        type="button"
                        onClick={() => setCheckIn({ ...checkIn, duration: min })}
                        className={`rounded-xl border py-2.5 text-sm font-bold transition ${
                          checkIn.duration === min
                            ? "border-[#FC4C02] bg-[#FC4C02] text-white"
                            : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                        }`}
                      >
                        {min}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Location */}
              <div className="mt-6">
                <span className="text-xs font-bold uppercase tracking-wide text-zinc-500">
                  Where are you working out?
                </span>
                <div className="mt-2.5 grid grid-cols-3 gap-3">
                  {[
                    { id: "Gym" as const, icon: Dumbbell },
                    { id: "Home" as const, icon: Home },
                    { id: "Outdoors" as const, icon: Trees },
                  ].map((loc) => {
                    const Icon = loc.icon;
                    return (
                      <button
                        key={loc.id}
                        type="button"
                        onClick={() => setCheckIn({ ...checkIn, location: loc.id })}
                        className={`flex items-center justify-center gap-2 rounded-2xl border py-3 text-sm font-bold transition ${
                          checkIn.location === loc.id
                            ? "border-[#FC4C02] bg-[#FFF3EE] text-[#FC4C02]"
                            : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        <span>{loc.id}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Home Equipment */}
              {checkIn.location === "Home" && (
                <div className="mt-6 rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-4">
                  <span className="text-xs font-bold uppercase tracking-wide text-zinc-500">
                    Equipment available at home
                  </span>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {[...new Set([...HOME_EQUIPMENT, ...checkIn.equipment])].map((eq) => {
                      const active = checkIn.equipment.includes(eq);
                      return (
                        <button
                          key={eq}
                          type="button"
                          onClick={() => toggleEquipment(eq)}
                          className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                            active
                              ? "border-[#FC4C02] bg-[#FC4C02] text-white"
                              : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100"
                          }`}
                        >
                          {eq}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-3 flex gap-2">
                    <input
                      type="text"
                      placeholder="Add custom equipment..."
                      value={customEquipment}
                      onChange={(e) => setCustomEquipment(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && addCustomEquipment()}
                      className="flex-1 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs focus:border-[#FC4C02] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={addCustomEquipment}
                      className="rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
                    >
                      Add
                    </button>
                  </div>
                </div>
              )}

              {/* Anything hurting */}
              <div className="mt-6">
                <span className="text-xs font-bold uppercase tracking-wide text-zinc-500">
                  Anything hurting today?
                </span>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {PAIN_OPTIONS.map((pain) => {
                    const active = checkIn.pains.includes(pain);
                    return (
                      <button
                        key={pain}
                        type="button"
                        onClick={() => togglePain(pain)}
                        className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                          active
                            ? pain === "Nothing"
                              ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                              : "border-rose-500 bg-rose-50 text-rose-700"
                            : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                        }`}
                      >
                        {pain}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  placeholder="Describe briefly (optional, e.g., tight left calf)"
                  value={checkIn.painNote}
                  onChange={(e) => setCheckIn({ ...checkIn, painNote: e.target.value })}
                  className="mt-3 w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm focus:border-[#FC4C02] focus:outline-none"
                />
              </div>

              {error && (
                <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <p className="font-bold">Could not generate workout</p>
                    <p className="mt-0.5 text-xs leading-relaxed">{error}</p>
                  </div>
                </div>
              )}

              <button
                onClick={handleGenerate}
                disabled={loading}
                className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#FC4C02] px-6 py-4 text-sm font-bold text-white shadow-sm transition hover:bg-[#e54502] disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Building your Moody Athlete plan...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generate My Workout
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* WORKOUT VIEW */}
        {view === "workout" && workout && (
          <div className="space-y-6">
            <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-[#FFF3EE] px-3 py-1 text-xs font-bold text-[#FC4C02]">
                  {workout.mood} · {workout.location}
                </span>
                <button
                  onClick={() => setView("checkin")}
                  className="text-xs font-semibold text-zinc-500 hover:text-zinc-900"
                >
                  Change Check-in
                </button>
              </div>
              <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-3xl">
                {workout.title}
              </h2>
              <p className="mt-2 text-sm text-zinc-600">{workout.summary}</p>

              <div className="mt-6 grid grid-cols-3 gap-3">
                <div className="rounded-2xl bg-zinc-50 p-4">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-500">
                    <Flame className="h-4 w-4 text-[#FC4C02]" />
                    <span>Burn</span>
                  </div>
                  <p className="mt-1 text-2xl font-extrabold tabular-nums text-zinc-900">
                    ~{workout.estimatedCalories}
                    <span className="ml-1 text-xs font-semibold text-zinc-500">kcal</span>
                  </p>
                </div>
                <div className="rounded-2xl bg-zinc-50 p-4">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-500">
                    <Clock className="h-4 w-4 text-[#FC4C02]" />
                    <span>Time</span>
                  </div>
                  <p className="mt-1 text-2xl font-extrabold tabular-nums text-zinc-900">
                    {workout.durationMinutes}
                    <span className="ml-1 text-xs font-semibold text-zinc-500">min</span>
                  </p>
                </div>
                <div className="rounded-2xl bg-zinc-50 p-4">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-500">
                    <Heart className="h-4 w-4 text-[#FC4C02]" />
                    <span>Intensity</span>
                  </div>
                  <p className="mt-1 text-xl font-extrabold text-zinc-900 sm:text-2xl">
                    {workout.intensity}
                  </p>
                </div>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">
                    Why this fits you today
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-emerald-900">
                    {workout.whyItFits}
                  </p>
                </div>
                <div className="rounded-2xl border border-amber-100 bg-amber-50/70 p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-amber-700">
                    Fun Fact
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-amber-900">
                    {workout.funFact}
                  </p>
                </div>
              </div>

              <div className="mt-6">
                <div className="flex items-center justify-between text-xs font-semibold text-zinc-600">
                  <span>Progress</span>
                  <span className="tabular-nums">
                    {completedCount}/{totalExercises} exercises ({progressPct}%)
                  </span>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-zinc-100">
                  <div
                    className="h-full rounded-full bg-[#FC4C02] transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <p className="text-xs font-semibold">{error}</p>
              </div>
            )}

            {workout.sections.map((section, sIdx) => (
              <div key={section.title} className="space-y-3">
                <h3 className="px-1 text-sm font-extrabold uppercase tracking-wider text-zinc-500">
                  {section.title}
                </h3>
                {section.exercises.map((ex, eIdx) => {
                  const key = `${sIdx}-${eIdx}`;
                  const flatItem: FlatExercise = {
                    key,
                    sectionIndex: sIdx,
                    exerciseIndex: eIdx,
                    sectionTitle: section.title,
                    exercise: ex,
                  };
                  const done = Boolean(completedMap[key]);
                  const expanded = Boolean(expandedMap[key]);
                  const isActive = activeKey === key;
                  const isSwapping = swappingKey === key;
                  const ytUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
                    ex.youtubeQuery || `${ex.name} proper form`
                  )}`;

                  return (
                    <div
                      key={key}
                      onClick={() => setActiveKey(key)}
                      className={`cursor-pointer rounded-2xl border bg-white p-4 shadow-sm transition ${
                        isActive ? "border-[#FC4C02] ring-2 ring-[#FC4C02]/15" : "border-zinc-200"
                      } ${done ? "bg-emerald-50/20" : ""}`}
                    >
                      <div className="flex items-start gap-3">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setCompletedMap((prev) => ({ ...prev, [key]: !prev[key] }));
                          }}
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition ${
                            done
                              ? "border-emerald-600 bg-emerald-600 text-white"
                              : "border-zinc-300 bg-white hover:border-[#FC4C02]"
                          }`}
                          aria-label={`Mark ${ex.name} complete`}
                        >
                          {done && <Check className="h-3.5 w-3.5" />}
                        </button>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h4
                                className={`text-base font-bold ${
                                  done ? "text-zinc-500 line-through" : "text-zinc-900"
                                }`}
                              >
                                {ex.name}
                              </h4>
                              <p className="mt-0.5 text-xs font-medium text-zinc-500">
                                {ex.sets} sets × {ex.reps} · Rest {ex.rest} · {ex.muscles}
                              </p>
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setExpandedMap((prev) => ({ ...prev, [key]: !prev[key] }));
                              }}
                              className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                            >
                              {expanded ? (
                                <ChevronUp className="h-4 w-4" />
                              ) : (
                                <ChevronDown className="h-4 w-4" />
                              )}
                            </button>
                          </div>

                          {/* Primary action row on EVERY exercise card */}
                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openCoachForExercise(flatItem);
                              }}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FC4C02] px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#e54502]"
                            >
                              <Mic className="h-3.5 w-3.5" />
                              Live Voice Coach
                            </button>
                            <button
                              type="button"
                              disabled={isSwapping}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSwapExercise(flatItem);
                              }}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-bold text-zinc-700 transition hover:border-[#FC4C02] hover:bg-[#FFF3EE] hover:text-[#FC4C02] disabled:opacity-50"
                            >
                              <RefreshCw className={`h-3.5 w-3.5 ${isSwapping ? "animate-spin" : ""}`} />
                              {isSwapping ? "Swapping..." : "Swap exercise"}
                            </button>
                            <a
                              href={ytUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-bold text-zinc-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              YouTube
                            </a>
                          </div>

                          {expanded && (
                            <div className="mt-3 space-y-2.5 border-t border-zinc-100 pt-3">
                              <p className="text-sm leading-relaxed text-zinc-700">
                                {ex.instructions}
                              </p>
                              <div className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900">
                                <span className="font-bold">Watch out for: </span>
                                {ex.commonMistake}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}

            <button
              onClick={handleSaveWorkout}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-zinc-900 px-6 py-4 text-sm font-bold text-white shadow-sm transition hover:bg-zinc-800"
            >
              <CheckCircle2 className="h-4 w-4" />
              Complete &amp; Save Workout
            </button>
          </div>
        )}

        {/* HISTORY VIEW */}
        {view === "history" && (
          <div className="space-y-6">
            {celebrationMsg && (
              <div className="flex items-start gap-3 rounded-3xl border border-emerald-200 bg-emerald-50 p-5 shadow-sm">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white">
                  <Trophy className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-sm font-extrabold text-emerald-900">
                    Workout Complete! Coach says:
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-emerald-800">
                    {celebrationMsg}
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
                <span className="text-xs font-semibold text-zinc-500">Workouts</span>
                <p className="mt-1 text-2xl font-extrabold tabular-nums">{totalWorkouts}</p>
              </div>
              <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
                <span className="text-xs font-semibold text-zinc-500">Total Minutes</span>
                <p className="mt-1 text-2xl font-extrabold tabular-nums">{totalMinutes}</p>
              </div>
              <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
                <span className="text-xs font-semibold text-zinc-500">Est. kcal</span>
                <p className="mt-1 text-2xl font-extrabold tabular-nums">{totalCalories}</p>
              </div>
            </div>

            {history.length === 0 ? (
              <div className="rounded-3xl border border-zinc-200 bg-white p-10 text-center">
                <p className="text-sm font-semibold text-zinc-700">No workouts saved yet.</p>
                <p className="mt-1 text-xs text-zinc-500">
                  Generate a workout and click &quot;Complete &amp; Save Workout&quot; to log it here.
                </p>
                <button
                  onClick={() => setView("checkin")}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#FC4C02] px-5 py-2.5 text-xs font-bold text-white"
                >
                  Create your first workout
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {history.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-base font-bold text-zinc-900">{item.title}</h3>
                      <span className="text-xs font-medium text-zinc-500">
                        {new Date(item.completedAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-[#FC4C02]">
                      {item.mood} · {item.location} · {item.durationMinutes} min · ~
                      {item.estimatedCalories} kcal
                    </p>
                    <p className="mt-2 text-xs text-zinc-600">
                      Completed {item.completedExercises}/{item.totalExercises} exercises
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* EXPANDABLE LIVE VOICE COACH PANEL */}
      {view === "workout" && workout && coachOpen && (
        <div className="fixed bottom-4 left-1/2 z-30 w-[calc(100%-1.5rem)] max-w-2xl -translate-x-1/2">
          <div className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-extrabold text-zinc-900">
                    Live Voice Coach
                  </span>
                  <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-bold text-zinc-600">
                    {voiceEngine}
                  </span>
                  {restSeconds > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF3EE] px-2.5 py-0.5 text-xs font-extrabold tabular-nums text-[#FC4C02]">
                      <Timer className="h-3 w-3" />
                      {restSeconds}s
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-zinc-500">
                  {coachThinking
                    ? "Coach is thinking..."
                    : listening
                    ? "Listening to you..."
                    : speaking
                    ? "Coach is speaking..."
                    : currentFlat
                    ? `Coaching: ${currentFlat.exercise.name}`
                    : "Ready"}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setHandsFree((h) => !h)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                    handsFree
                      ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                      : "border-zinc-200 bg-zinc-50 text-zinc-600"
                  }`}
                >
                  Hands-free: {handsFree ? "ON" : "OFF"}
                </button>
                <button
                  onClick={() => setMuted((m) => !m)}
                  className="rounded-xl p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
                  aria-label="Toggle mute"
                >
                  {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
                <button
                  onClick={() => setCoachOpen(false)}
                  className="rounded-xl p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
                  aria-label="Close coach"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {ttsNotice && (
              <p className="mt-2.5 rounded-xl bg-amber-50 px-3 py-1.5 text-[11px] text-amber-800">
                {ttsNotice}
              </p>
            )}

            <div className="mt-3 max-h-28 space-y-1.5 overflow-y-auto pr-1 text-xs">
              {messages.slice(-3).map((m) => (
                <div
                  key={m.id}
                  className={`rounded-xl px-3 py-2 ${
                    m.role === "user"
                      ? "ml-10 bg-zinc-100 text-right font-medium text-zinc-800"
                      : "mr-10 bg-[#FFF3EE] text-zinc-900"
                  }`}
                >
                  {m.text}
                </div>
              ))}
            </div>

            {/* Big Talk Button + Text Input */}
            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
              <button
                onClick={toggleMic}
                disabled={coachThinking}
                className={`inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold text-white shadow-sm transition sm:w-auto ${
                  listening
                    ? "animate-pulse bg-rose-600"
                    : speaking
                    ? "bg-emerald-600"
                    : "bg-[#FC4C02] hover:bg-[#e54502]"
                }`}
              >
                {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                <span>
                  {listening ? "Listening..." : speaking ? "Speaking..." : "Tap to speak"}
                </span>
              </button>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!coachInput.trim()) return;
                  sendCoachCommand(coachInput);
                  setCoachInput("");
                }}
                className="flex flex-1 gap-2"
              >
                <input
                  type="text"
                  value={coachInput}
                  onChange={(e) => setCoachInput(e.target.value)}
                  placeholder="Or type: e.g. my back hurts, done..."
                  className="flex-1 rounded-2xl border border-zinc-200 px-3.5 py-2.5 text-xs focus:border-[#FC4C02] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={coachThinking || !coachInput.trim()}
                  className="rounded-2xl bg-zinc-900 px-3.5 py-2.5 text-white transition hover:bg-zinc-800 disabled:opacity-40"
                  aria-label="Send message"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {[
                { label: "I don't get it", cmd: "I don't understand this exercise, can you explain it simply?" },
                { label: "My back hurts", cmd: "My lower back hurts on this one, what should I do?" },
                { label: "Done, what's next?", cmd: "I'm done with this exercise, what's next?" },
                { label: "30s rest", cmd: "Start a 30 second rest timer" },
              ].map((chip) => (
                <button
                  key={chip.label}
                  disabled={coachThinking}
                  onClick={() => sendCoachCommand(chip.cmd)}
                  className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-[11px] font-semibold text-zinc-700 transition hover:border-[#FC4C02] hover:bg-[#FFF3EE] hover:text-[#FC4C02] disabled:opacity-50"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
