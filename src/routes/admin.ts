import { Router, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../data/database';
import { authenticateToken, requireAdmin, AuthRequest } from '../middleware/auth';
import type { AudioLesson, DailyMessage, Sign, Page } from '../types';

const router = Router();

// All admin routes require authentication and admin role
router.use(authenticateToken);
router.use(requireAdmin);

// ============ USERS ============

// GET /api/admin/users
router.get('/users', (req: AuthRequest, res: Response) => {
  try {
    const users = Array.from(db.users.values()).map(u => ({
      id: u.id,
      email: u.email,
      name: u.name,
      role: u.role,
      lantern_health: u.lantern_health,
      sparks: u.sparks,
      streak_days: u.streak_days,
      subscription_status: u.subscription_status,
      trial_started_at: u.trial_started_at,
      trial_ends_at: u.trial_ends_at,
      created_at: u.created_at,
    }));

    // Optional search
    const { search } = req.query;
    let filtered = users;
    if (search) {
      const searchLower = (search as string).toLowerCase();
      filtered = users.filter(u => 
        u.email.toLowerCase().includes(searchLower) || 
        u.name.toLowerCase().includes(searchLower)
      );
    }

    res.json({ users: filtered, total: filtered.length });
  } catch (error) {
    console.error('Admin get users error:', error);
    res.status(500).json({ error: 'Failed to get users' });
  }
});

// GET /api/admin/users/:id
router.get('/users/:id', (req: AuthRequest, res: Response) => {
  try {
    const user = db.findUserById(req.params.id);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const moodEntries = db.getMoodEntriesByUserId(user.id);
    const journalEntries = db.getJournalEntriesByUserId(user.id);
    const foundSigns = db.getUserSignsByUserId(user.id);
    const goals = db.getGoalsByUserId(user.id);
    const receipts = db.getReceiptsByUserId(user.id);

    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        lantern_health: user.lantern_health,
        sparks: user.sparks,
        streak_days: user.streak_days,
        subscription_status: user.subscription_status,
        trial_started_at: user.trial_started_at,
        trial_ends_at: user.trial_ends_at,
        created_at: user.created_at,
        updated_at: user.updated_at,
      },
      stats: {
        mood_entries: moodEntries.length,
        journal_entries: journalEntries.length,
        signs_found: foundSigns.length,
        goals_created: goals.length,
        goals_achieved: goals.filter(g => g.status === 'achieved').length,
        receipts_generated: receipts.length,
      },
    });
  } catch (error) {
    console.error('Admin get user error:', error);
    res.status(500).json({ error: 'Failed to get user' });
  }
});

// PATCH /api/admin/users/:id
router.patch('/users/:id', (req: AuthRequest, res: Response) => {
  try {
    const user = db.findUserById(req.params.id);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const { subscription_status, role, lantern_health, sparks } = req.body;

    if (subscription_status) user.subscription_status = subscription_status;
    if (role && ['user', 'admin'].includes(role)) user.role = role;
    if (typeof lantern_health === 'number') user.lantern_health = Math.max(0, Math.min(100, lantern_health));
    if (typeof sparks === 'number') user.sparks = Math.max(0, sparks);

    user.updated_at = new Date();
    db.users.set(user.id, user);

    res.json({ user: { ...user, password_hash: undefined } });
  } catch (error) {
    console.error('Admin update user error:', error);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

// ============ ANALYTICS ============

// GET /api/admin/analytics
router.get('/analytics', (req: AuthRequest, res: Response) => {
  try {
    const users = Array.from(db.users.values());
    const moodEntries = Array.from(db.moodEntries.values());
    const journalEntries = Array.from(db.journalEntries.values());
    const foundSigns = Array.from(db.userSigns.values());
    const goals = Array.from(db.goals.values());
    const receipts = Array.from(db.receipts.values());

    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    res.json({
      users: {
        total: users.length,
        on_trial: users.filter(u => u.subscription_status === 'free_trial').length,
        active: users.filter(u => u.subscription_status === 'active').length,
        expired: users.filter(u => u.subscription_status === 'expired').length,
        new_last_7_days: users.filter(u => new Date(u.created_at) > sevenDaysAgo).length,
      },
      engagement: {
        total_mood_entries: moodEntries.length,
        total_journal_entries: journalEntries.length,
        total_signs_found: foundSigns.length,
        total_goals: goals.length,
        goals_achieved: goals.filter(g => g.status === 'achieved').length,
        total_receipts: receipts.length,
      },
      recent_activity: {
        mood_entries_7d: moodEntries.filter(m => new Date(m.created_at) > sevenDaysAgo).length,
        journal_entries_7d: journalEntries.filter(j => new Date(j.created_at) > sevenDaysAgo).length,
        signs_found_7d: foundSigns.filter(s => new Date(s.found_at) > sevenDaysAgo).length,
      },
    });
  } catch (error) {
    console.error('Admin get analytics error:', error);
    res.status(500).json({ error: 'Failed to get analytics' });
  }
});

// ============ LESSONS ============

// GET /api/admin/lessons
router.get('/lessons', (req: AuthRequest, res: Response) => {
  try {
    const lessons = Array.from(db.audioLessons.values()).sort((a, b) => a.step_number - b.step_number);
    res.json({ lessons });
  } catch (error) {
    console.error('Admin get lessons error:', error);
    res.status(500).json({ error: 'Failed to get lessons' });
  }
});

// POST /api/admin/lessons
router.post('/lessons', (req: AuthRequest, res: Response) => {
  try {
    const { step_number, title, description, audio_url, duration_seconds, is_premium } = req.body;

    if (!step_number || !title) {
      res.status(400).json({ error: 'Step number and title are required' });
      return;
    }

    const lesson: AudioLesson = {
      id: uuidv4(),
      step_number,
      title,
      description: description || '',
      audio_url: audio_url || '',
      duration_seconds: duration_seconds || 0,
      is_premium: is_premium || false,
      created_at: new Date(),
    };

    db.audioLessons.set(lesson.id, lesson);
    res.status(201).json({ lesson });
  } catch (error) {
    console.error('Admin create lesson error:', error);
    res.status(500).json({ error: 'Failed to create lesson' });
  }
});

// PATCH /api/admin/lessons/:id
router.patch('/lessons/:id', (req: AuthRequest, res: Response) => {
  try {
    const lesson = db.audioLessons.get(req.params.id);
    if (!lesson) {
      res.status(404).json({ error: 'Lesson not found' });
      return;
    }

    const { step_number, title, description, audio_url, duration_seconds, is_premium } = req.body;

    if (step_number !== undefined) lesson.step_number = step_number;
    if (title !== undefined) lesson.title = title;
    if (description !== undefined) lesson.description = description;
    if (audio_url !== undefined) lesson.audio_url = audio_url;
    if (duration_seconds !== undefined) lesson.duration_seconds = duration_seconds;
    if (is_premium !== undefined) lesson.is_premium = is_premium;

    db.audioLessons.set(lesson.id, lesson);
    res.json({ lesson });
  } catch (error) {
    console.error('Admin update lesson error:', error);
    res.status(500).json({ error: 'Failed to update lesson' });
  }
});

// DELETE /api/admin/lessons/:id
router.delete('/lessons/:id', (req: AuthRequest, res: Response) => {
  try {
    if (!db.audioLessons.has(req.params.id)) {
      res.status(404).json({ error: 'Lesson not found' });
      return;
    }
    db.audioLessons.delete(req.params.id);
    res.json({ message: 'Lesson deleted' });
  } catch (error) {
    console.error('Admin delete lesson error:', error);
    res.status(500).json({ error: 'Failed to delete lesson' });
  }
});

// ============ MESSAGES ============

// GET /api/admin/messages
router.get('/messages', (req: AuthRequest, res: Response) => {
  try {
    const messages = Array.from(db.dailyMessages.values());
    res.json({ messages });
  } catch (error) {
    console.error('Admin get messages error:', error);
    res.status(500).json({ error: 'Failed to get messages' });
  }
});

// POST /api/admin/messages
router.post('/messages', (req: AuthRequest, res: Response) => {
  try {
    const { content, category, is_active } = req.body;

    if (!content) {
      res.status(400).json({ error: 'Content is required' });
      return;
    }

    const message: DailyMessage = {
      id: uuidv4(),
      content,
      category: category || 'general',
      is_active: is_active !== false,
    };

    db.dailyMessages.set(message.id, message);
    res.status(201).json({ message });
  } catch (error) {
    console.error('Admin create message error:', error);
    res.status(500).json({ error: 'Failed to create message' });
  }
});

// PATCH /api/admin/messages/:id
router.patch('/messages/:id', (req: AuthRequest, res: Response) => {
  try {
    const message = db.dailyMessages.get(req.params.id);
    if (!message) {
      res.status(404).json({ error: 'Message not found' });
      return;
    }

    const { content, category, is_active } = req.body;

    if (content !== undefined) message.content = content;
    if (category !== undefined) message.category = category;
    if (is_active !== undefined) message.is_active = is_active;

    db.dailyMessages.set(message.id, message);
    res.json({ message });
  } catch (error) {
    console.error('Admin update message error:', error);
    res.status(500).json({ error: 'Failed to update message' });
  }
});

// DELETE /api/admin/messages/:id
router.delete('/messages/:id', (req: AuthRequest, res: Response) => {
  try {
    if (!db.dailyMessages.has(req.params.id)) {
      res.status(404).json({ error: 'Message not found' });
      return;
    }
    db.dailyMessages.delete(req.params.id);
    res.json({ message: 'Message deleted' });
  } catch (error) {
    console.error('Admin delete message error:', error);
    res.status(500).json({ error: 'Failed to delete message' });
  }
});

// ============ SIGNS ============

// GET /api/admin/signs
router.get('/signs', (req: AuthRequest, res: Response) => {
  try {
    const signs = Array.from(db.signs.values());
    res.json({ signs });
  } catch (error) {
    console.error('Admin get signs error:', error);
    res.status(500).json({ error: 'Failed to get signs' });
  }
});

// POST /api/admin/signs
router.post('/signs', (req: AuthRequest, res: Response) => {
  try {
    const { name, emoji, description, category, is_active } = req.body;

    if (!name || !emoji) {
      res.status(400).json({ error: 'Name and emoji are required' });
      return;
    }

    const sign: Sign = {
      id: uuidv4(),
      name,
      emoji,
      description: description || '',
      category: category || 'general',
      is_active: is_active !== false,
    };

    db.signs.set(sign.id, sign);
    res.status(201).json({ sign });
  } catch (error) {
    console.error('Admin create sign error:', error);
    res.status(500).json({ error: 'Failed to create sign' });
  }
});

// PATCH /api/admin/signs/:id
router.patch('/signs/:id', (req: AuthRequest, res: Response) => {
  try {
    const sign = db.signs.get(req.params.id);
    if (!sign) {
      res.status(404).json({ error: 'Sign not found' });
      return;
    }

    const { name, emoji, description, category, is_active } = req.body;

    if (name !== undefined) sign.name = name;
    if (emoji !== undefined) sign.emoji = emoji;
    if (description !== undefined) sign.description = description;
    if (category !== undefined) sign.category = category;
    if (is_active !== undefined) sign.is_active = is_active;

    db.signs.set(sign.id, sign);
    res.json({ sign });
  } catch (error) {
    console.error('Admin update sign error:', error);
    res.status(500).json({ error: 'Failed to update sign' });
  }
});

// DELETE /api/admin/signs/:id
router.delete('/signs/:id', (req: AuthRequest, res: Response) => {
  try {
    if (!db.signs.has(req.params.id)) {
      res.status(404).json({ error: 'Sign not found' });
      return;
    }
    db.signs.delete(req.params.id);
    res.json({ message: 'Sign deleted' });
  } catch (error) {
    console.error('Admin delete sign error:', error);
    res.status(500).json({ error: 'Failed to delete sign' });
  }
});

// ============ PAGES ============

// GET /api/admin/pages
router.get('/pages', (req: AuthRequest, res: Response) => {
  try {
    const pages = Array.from(db.pages.values());
    res.json({ pages });
  } catch (error) {
    console.error('Admin get pages error:', error);
    res.status(500).json({ error: 'Failed to get pages' });
  }
});

// POST /api/admin/pages
router.post('/pages', (req: AuthRequest, res: Response) => {
  try {
    const { slug, title, content, is_published } = req.body;

    if (!slug || !title) {
      res.status(400).json({ error: 'Slug and title are required' });
      return;
    }

    const page: Page = {
      id: uuidv4(),
      slug,
      title,
      content: content || '',
      is_published: is_published !== false,
      created_at: new Date(),
      updated_at: new Date(),
    };

    db.pages.set(page.id, page);
    res.status(201).json({ page });
  } catch (error) {
    console.error('Admin create page error:', error);
    res.status(500).json({ error: 'Failed to create page' });
  }
});

// PATCH /api/admin/pages/:id
router.patch('/pages/:id', (req: AuthRequest, res: Response) => {
  try {
    const page = db.pages.get(req.params.id);
    if (!page) {
      res.status(404).json({ error: 'Page not found' });
      return;
    }

    const { slug, title, content, is_published } = req.body;

    if (slug !== undefined) page.slug = slug;
    if (title !== undefined) page.title = title;
    if (content !== undefined) page.content = content;
    if (is_published !== undefined) page.is_published = is_published;
    page.updated_at = new Date();

    db.pages.set(page.id, page);
    res.json({ page });
  } catch (error) {
    console.error('Admin update page error:', error);
    res.status(500).json({ error: 'Failed to update page' });
  }
});

// DELETE /api/admin/pages/:id
router.delete('/pages/:id', (req: AuthRequest, res: Response) => {
  try {
    if (!db.pages.has(req.params.id)) {
      res.status(404).json({ error: 'Page not found' });
      return;
    }
    db.pages.delete(req.params.id);
    res.json({ message: 'Page deleted' });
  } catch (error) {
    console.error('Admin delete page error:', error);
    res.status(500).json({ error: 'Failed to delete page' });
  }
});

// ============ PRICING ============

// GET /api/admin/pricing
router.get('/pricing', (req: AuthRequest, res: Response) => {
  try {
    res.json({ pricing: db.pricingConfig });
  } catch (error) {
    console.error('Admin get pricing error:', error);
    res.status(500).json({ error: 'Failed to get pricing' });
  }
});

// PATCH /api/admin/pricing
router.patch('/pricing', (req: AuthRequest, res: Response) => {
  try {
    const { monthly_price, annual_price, trial_days, currency } = req.body;

    if (monthly_price !== undefined) db.pricingConfig.monthly_price = monthly_price;
    if (annual_price !== undefined) db.pricingConfig.annual_price = annual_price;
    if (trial_days !== undefined) db.pricingConfig.trial_days = trial_days;
    if (currency !== undefined) db.pricingConfig.currency = currency;

    res.json({ pricing: db.pricingConfig });
  } catch (error) {
    console.error('Admin update pricing error:', error);
    res.status(500).json({ error: 'Failed to update pricing' });
  }
});

// ============ APP SETTINGS ============

// GET /api/admin/settings
router.get('/settings', (req: AuthRequest, res: Response) => {
  try {
    res.json({ settings: db.getAppSettings() });
  } catch (error) {
    console.error('Admin get settings error:', error);
    res.status(500).json({ error: 'Failed to get settings' });
  }
});

// PATCH /api/admin/settings
router.patch('/settings', (req: AuthRequest, res: Response) => {
  try {
    const { free_trial_days, card_visibility } = req.body;

    const updates: { free_trial_days?: number; card_visibility?: typeof req.body.card_visibility } = {};
    
    if (free_trial_days !== undefined) {
      if (typeof free_trial_days !== 'number' || free_trial_days < 1) {
        res.status(400).json({ error: 'free_trial_days must be a positive number' });
        return;
      }
      updates.free_trial_days = free_trial_days;
    }
    
    if (card_visibility !== undefined) {
      updates.card_visibility = card_visibility;
    }

    const settings = db.updateAppSettings(updates);
    res.json({ settings });
  } catch (error) {
    console.error('Admin update settings error:', error);
    res.status(500).json({ error: 'Failed to update settings' });
  }
});

export default router;
