export interface User {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  role: 'user' | 'admin';
  lantern_health: number;
  sparks: number;
  streak_days: number;
  subscription_status: 'free_trial' | 'active' | 'cancelled' | 'expired';
  trial_started_at: Date | null;
  trial_ends_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

export interface MoodEntry {
  id: string;
  user_id: string;
  mood: 1 | 2 | 3 | 4 | 5;
  tags: string[];
  notes: string | null;
  created_at: Date;
}

export interface JournalEntry {
  id: string;
  user_id: string;
  prompt_id: string | null;
  content: string;
  mood_at_time: number | null;
  created_at: Date;
}

export interface Sign {
  id: string;
  name: string;
  emoji: string;
  description: string;
  category: string;
  is_active: boolean;
}

export interface UserSign {
  id: string;
  user_id: string;
  sign_id: string;
  context: string | null;
  found_at: Date;
}

export interface ActiveSign {
  id: string;
  user_id: string;
  sign_id: string;
  activated_at: Date;
}

export interface Goal {
  id: string;
  user_id: string;
  title: string;
  category: string;
  status: 'active' | 'achieved' | 'abandoned';
  achieved_at: Date | null;
  created_at: Date;
}

export interface Receipt {
  id: string;
  user_id: string;
  goal_id: string;
  days_on_road: number;
  signs_logged: number;
  sessions_completed: number;
  best_streak: number;
  probability_beaten: number;
  created_at: Date;
}

export interface AudioLesson {
  id: string;
  step_number: number;
  title: string;
  description: string;
  audio_url: string;
  duration_seconds: number;
  is_premium: boolean;
  created_at: Date;
}

export interface DailyMessage {
  id: string;
  content: string;
  category: string;
  is_active: boolean;
}

export interface Page {
  id: string;
  slug: string;
  title: string;
  content: string;
  is_published: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface RefreshToken {
  id: string;
  user_id: string;
  token: string;
  expires_at: Date;
  created_at: Date;
}

export interface PricingConfig {
  monthly_price: number;
  annual_price: number;
  trial_days: number;
  currency: string;
}

export interface JwtPayload {
  userId: string;
  email: string;
  role: 'user' | 'admin';
}

export interface CardVisibility {
  desktop: boolean;
  tablet: boolean;
  mobile: boolean;
}

export interface CardVisibilitySettings {
  heroCarousel: CardVisibility;
  todayCard: CardVisibility;
  sparksRewards: CardVisibility;
  tribesCard: CardVisibility;
  latestWin: CardVisibility;
  manifestedWins: CardVisibility;
  personalGreeting: CardVisibility;
  exploreByIntention: CardVisibility;
  startYourJourney: CardVisibility;
  whatOthersLove: CardVisibility;
  editorsPicks: CardVisibility;
  userStories: CardVisibility;
  blogSection: CardVisibility;
  newsletterSignup: CardVisibility;
}

export interface AppSettings {
  free_trial_days: number;
  card_visibility: CardVisibilitySettings;
}
