export type GoalType =
  | "Lose weight"
  | "Build muscle"
  | "Improve fitness & endurance"
  | "Mobility, healthy back & stress relief"
  | "Stay active & build consistency";

export type ExperienceLevel = "Beginner" | "Intermediate" | "Advanced";

export type Gender = "Female" | "Male" | "Non-binary" | "Prefer not to say";

export interface UserProfile {
  age: number;
  weight: number;
  height: number;
  gender: Gender;
  level: ExperienceLevel;
  goal: GoalType;
}

export interface WeatherInfo {
  tempC: number;
  condition: string;
  isRainy: boolean;
}

export interface CheckInData {
  mood: string;
  moodNote: string;
  energy: number;
  duration: number;
  location: "Gym" | "Home" | "Outdoors";
  equipment: string[];
  pains: string[];
  painNote: string;
}

export interface Exercise {
  name: string;
  sets: number;
  reps: string;
  rest: string;
  muscles: string;
  instructions: string;
  commonMistake: string;
  youtubeQuery: string;
}

export interface WorkoutSection {
  title: string;
  exercises: Exercise[];
}

export interface WorkoutPlan {
  id: string;
  createdAt: string;
  title: string;
  summary: string;
  estimatedCalories: number;
  durationMinutes: number;
  intensity: "Low" | "Moderate" | "High";
  targetMuscles: string[];
  whyItFits: string;
  funFact: string;
  mood: string;
  location: string;
  sections: WorkoutSection[];
}

export interface SavedWorkout extends WorkoutPlan {
  completedAt: string;
  completedExercises: number;
  totalExercises: number;
}

export type CoachAction =
  | "none"
  | "next_exercise"
  | "skip_exercise"
  | "start_timer_30"
  | "start_timer_60";

export interface CoachMessage {
  id: string;
  role: "user" | "coach";
  text: string;
}
