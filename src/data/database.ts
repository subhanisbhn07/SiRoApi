import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcryptjs';
import type {
  User,
  MoodEntry,
  JournalEntry,
  Sign,
  UserSign,
  ActiveSign,
  Goal,
  Receipt,
  AudioLesson,
  DailyMessage,
  Page,
  RefreshToken,
  PricingConfig,
  AppSettings,
  CardVisibilitySettings,
} from '../types';

class InMemoryDatabase {
  users: Map<string, User> = new Map();
  moodEntries: Map<string, MoodEntry> = new Map();
  journalEntries: Map<string, JournalEntry> = new Map();
  signs: Map<string, Sign> = new Map();
  userSigns: Map<string, UserSign> = new Map();
  activeSigns: Map<string, ActiveSign> = new Map();
  goals: Map<string, Goal> = new Map();
  receipts: Map<string, Receipt> = new Map();
  audioLessons: Map<string, AudioLesson> = new Map();
  dailyMessages: Map<string, DailyMessage> = new Map();
  pages: Map<string, Page> = new Map();
  refreshTokens: Map<string, RefreshToken> = new Map();
  pricingConfig: PricingConfig = {
    monthly_price: 11.11,
    annual_price: 88.88,
    trial_days: 7,
    currency: 'USD',
  };

  // Default card visibility: all cards visible on all devices
  private defaultCardVisibility: CardVisibilitySettings = {
    heroCarousel: { desktop: true, tablet: true, mobile: true },
    todayCard: { desktop: true, tablet: true, mobile: true },
    sparksRewards: { desktop: true, tablet: true, mobile: true },
    tribesCard: { desktop: true, tablet: true, mobile: true },
    latestWin: { desktop: true, tablet: true, mobile: true },
    manifestedWins: { desktop: true, tablet: true, mobile: true },
    personalGreeting: { desktop: true, tablet: true, mobile: true },
    exploreByIntention: { desktop: true, tablet: true, mobile: true },
    startYourJourney: { desktop: true, tablet: true, mobile: true },
    whatOthersLove: { desktop: true, tablet: true, mobile: true },
    editorsPicks: { desktop: true, tablet: true, mobile: true },
    userStories: { desktop: true, tablet: true, mobile: true },
    blogSection: { desktop: true, tablet: true, mobile: true },
    newsletterSignup: { desktop: true, tablet: true, mobile: true },
  };

  appSettings: AppSettings = {
    free_trial_days: 7,
    card_visibility: this.defaultCardVisibility,
  };

  constructor() {
    this.seedData();
  }

  private async seedData() {
    // Seed admin user
    const adminPasswordHash = await bcrypt.hash('admin123', 10);
    const adminUser: User = {
      id: uuidv4(),
      email: 'admin@signroad.com',
      password_hash: adminPasswordHash,
      name: 'Admin',
      role: 'admin',
      lantern_health: 100,
      sparks: 1000,
      streak_days: 0,
      subscription_status: 'active',
      trial_started_at: null,
      trial_ends_at: null,
      created_at: new Date(),
      updated_at: new Date(),
    };
    this.users.set(adminUser.id, adminUser);

    // Seed demo user
    const demoPasswordHash = await bcrypt.hash('demo123', 10);
    const trialStart = new Date();
    const trialEnd = new Date(trialStart.getTime() + 7 * 24 * 60 * 60 * 1000);
    const demoUser: User = {
      id: uuidv4(),
      email: 'demo@signroad.com',
      password_hash: demoPasswordHash,
      name: 'Demo User',
      role: 'user',
      lantern_health: 75,
      sparks: 150,
      streak_days: 3,
      subscription_status: 'free_trial',
      trial_started_at: trialStart,
      trial_ends_at: trialEnd,
      created_at: new Date(),
      updated_at: new Date(),
    };
    this.users.set(demoUser.id, demoUser);

    // Seed signs catalog
    const signsData = [
      { name: 'White Feather', emoji: '🪶', description: 'A white feather crossing your path', category: 'nature' },
      { name: 'Butterfly', emoji: '🦋', description: 'A butterfly appearing unexpectedly', category: 'nature' },
      { name: 'Rainbow', emoji: '🌈', description: 'Seeing a rainbow in the sky', category: 'nature' },
      { name: 'Repeating Numbers', emoji: '🔢', description: 'Seeing 11:11, 222, 333, etc.', category: 'numbers' },
      { name: 'Coin', emoji: '🪙', description: 'Finding a coin on the ground', category: 'objects' },
      { name: 'Cardinal', emoji: '🐦', description: 'Spotting a red cardinal bird', category: 'nature' },
      { name: 'Dragonfly', emoji: '🪰', description: 'A dragonfly crossing your path', category: 'nature' },
      { name: 'Ladybug', emoji: '🐞', description: 'Seeing a ladybug', category: 'nature' },
      { name: 'Four-Leaf Clover', emoji: '🍀', description: 'Finding a four-leaf clover', category: 'nature' },
      { name: 'Shooting Star', emoji: '⭐', description: 'Witnessing a shooting star', category: 'celestial' },
      { name: 'Double Rainbow', emoji: '🌈', description: 'Seeing a double rainbow', category: 'nature' },
      { name: 'Owl', emoji: '🦉', description: 'Hearing or seeing an owl', category: 'nature' },
      { name: 'Hawk', emoji: '🦅', description: 'Spotting a hawk soaring', category: 'nature' },
      { name: 'Hummingbird', emoji: '🐦', description: 'A hummingbird visiting you', category: 'nature' },
      { name: 'Cloud Shape', emoji: '☁️', description: 'Seeing a meaningful shape in clouds', category: 'celestial' },
    ];

    signsData.forEach((sign) => {
      const id = uuidv4();
      this.signs.set(id, {
        id,
        ...sign,
        is_active: true,
      });
    });

    // Seed audio lessons
    const lessonsData = [
      { step_number: 1, title: 'Welcome to Your Journey', description: 'Introduction to manifestation and the SignRoad method', duration_seconds: 600, is_premium: false },
      { step_number: 2, title: 'Setting Your Intention', description: 'Learn how to set clear, powerful intentions', duration_seconds: 720, is_premium: false },
      { step_number: 3, title: 'How to Spot Signs', description: 'Training your awareness to notice synchronicities', duration_seconds: 540, is_premium: false },
      { step_number: 4, title: 'The Power of Belief', description: 'Understanding the role of belief in manifestation', duration_seconds: 660, is_premium: false },
      { step_number: 5, title: 'Gratitude Practice', description: 'Cultivating gratitude to amplify your manifestations', duration_seconds: 480, is_premium: false },
      { step_number: 6, title: 'Visualization Techniques', description: 'Advanced visualization for faster results', duration_seconds: 780, is_premium: false },
      { step_number: 7, title: 'Releasing Resistance', description: 'Letting go of blocks and limiting beliefs', duration_seconds: 840, is_premium: false },
      { step_number: 8, title: 'Advanced Sign Reading', description: 'Deeper interpretation of signs from the universe', duration_seconds: 720, is_premium: true },
      { step_number: 9, title: 'Manifestation Meditation', description: 'Guided meditation for manifestation', duration_seconds: 900, is_premium: true },
      { step_number: 10, title: 'Tribe Energy', description: 'Harnessing collective energy with your tribe', duration_seconds: 600, is_premium: true },
    ];

    lessonsData.forEach((lesson) => {
      const id = uuidv4();
      this.audioLessons.set(id, {
        id,
        ...lesson,
        audio_url: `/audio/step-${lesson.step_number}.mp3`,
        created_at: new Date(),
      });
    });

    // Seed daily messages
    const messagesData = [
      { content: '{name}, the universe is aligning in your favor today. Trust the signs you\'re about to receive—they\'re meant specifically for you.', category: 'encouragement' },
      { content: 'Today is a powerful day for manifestation, {name}. Keep your thoughts focused on what you want to attract.', category: 'motivation' },
      { content: '{name}, remember that every sign you see is confirmation that you\'re on the right path. Stay open and aware.', category: 'awareness' },
      { content: 'Your energy is magnetic today, {name}. The universe is responding to your vibration.', category: 'energy' },
      { content: '{name}, trust the timing of your life. What\'s meant for you is making its way to you right now.', category: 'trust' },
      { content: 'The signs are everywhere, {name}. Today, pay special attention to what crosses your path.', category: 'awareness' },
      { content: '{name}, your manifestation is closer than you think. Keep believing and taking inspired action.', category: 'motivation' },
      { content: 'Today, {name}, let go of any doubts. The universe has heard your intentions and is working on your behalf.', category: 'trust' },
      { content: '{name}, your lantern is burning bright. Keep nurturing your practice and watch the magic unfold.', category: 'encouragement' },
      { content: 'Every step you take on this road brings you closer to your dreams, {name}. Keep walking with faith.', category: 'motivation' },
    ];

    messagesData.forEach((message) => {
      const id = uuidv4();
      this.dailyMessages.set(id, {
        id,
        ...message,
        is_active: true,
      });
    });

    // Seed pages
    const pagesData = [
      { slug: 'privacy', title: 'Privacy Policy', content: '# Privacy Policy\n\nYour privacy is important to us...', is_published: true },
      { slug: 'terms', title: 'Terms of Service', content: '# Terms of Service\n\nBy using SignRoad...', is_published: true },
      { slug: 'about', title: 'About SignRoad', content: '# About SignRoad\n\nSignRoad is a manifestation platform...', is_published: true },
    ];

    pagesData.forEach((page) => {
      const id = uuidv4();
      this.pages.set(id, {
        id,
        ...page,
        created_at: new Date(),
        updated_at: new Date(),
      });
    });
  }

  // Helper methods
  findUserByEmail(email: string): User | undefined {
    return Array.from(this.users.values()).find((u) => u.email === email);
  }

  findUserById(id: string): User | undefined {
    return this.users.get(id);
  }

  getMoodEntriesByUserId(userId: string): MoodEntry[] {
    return Array.from(this.moodEntries.values()).filter((m) => m.user_id === userId);
  }

  getJournalEntriesByUserId(userId: string): JournalEntry[] {
    return Array.from(this.journalEntries.values()).filter((j) => j.user_id === userId);
  }

  getActiveSignsByUserId(userId: string): ActiveSign[] {
    return Array.from(this.activeSigns.values()).filter((a) => a.user_id === userId);
  }

  getUserSignsByUserId(userId: string): UserSign[] {
    return Array.from(this.userSigns.values()).filter((u) => u.user_id === userId);
  }

  getGoalsByUserId(userId: string): Goal[] {
    return Array.from(this.goals.values()).filter((g) => g.user_id === userId);
  }

  getReceiptsByUserId(userId: string): Receipt[] {
    return Array.from(this.receipts.values()).filter((r) => r.user_id === userId);
  }

  findRefreshToken(token: string): RefreshToken | undefined {
    return Array.from(this.refreshTokens.values()).find((t) => t.token === token);
  }

  deleteRefreshTokensByUserId(userId: string): void {
    for (const [key, token] of this.refreshTokens.entries()) {
      if (token.user_id === userId) {
        this.refreshTokens.delete(key);
      }
    }
  }

  getAppSettings(): AppSettings {
    return this.appSettings;
  }

  updateAppSettings(updates: Partial<AppSettings>): AppSettings {
    if (updates.free_trial_days !== undefined) {
      this.appSettings.free_trial_days = updates.free_trial_days;
    }
    if (updates.card_visibility !== undefined) {
      this.appSettings.card_visibility = updates.card_visibility;
    }
    return this.appSettings;
  }
}

export const db = new InMemoryDatabase();
