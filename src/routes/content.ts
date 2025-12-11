import { Router, Response } from 'express';
import { db } from '../data/database';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /api/lessons
router.get('/lessons', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    const user = db.findUserById(req.user!.userId);
    const lessons = Array.from(db.audioLessons.values()).sort((a, b) => a.step_number - b.step_number);

    // Check subscription status for premium content
    const hasAccess = user && (
      user.subscription_status === 'active' || 
      (user.subscription_status === 'free_trial' && user.trial_ends_at && new Date(user.trial_ends_at) > new Date())
    );

    const lessonsWithAccess = lessons.map(lesson => ({
      ...lesson,
      has_access: !lesson.is_premium || hasAccess,
      audio_url: (!lesson.is_premium || hasAccess) ? lesson.audio_url : null,
    }));

    res.json({ lessons: lessonsWithAccess });
  } catch (error) {
    console.error('Get lessons error:', error);
    res.status(500).json({ error: 'Failed to get lessons' });
  }
});

// GET /api/lessons/:id
router.get('/lessons/:id', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    const lesson = db.audioLessons.get(req.params.id);
    if (!lesson) {
      res.status(404).json({ error: 'Lesson not found' });
      return;
    }

    const user = db.findUserById(req.user!.userId);
    const hasAccess = user && (
      user.subscription_status === 'active' || 
      (user.subscription_status === 'free_trial' && user.trial_ends_at && new Date(user.trial_ends_at) > new Date())
    );

    if (lesson.is_premium && !hasAccess) {
      res.status(403).json({ error: 'Premium subscription required', lesson: { ...lesson, audio_url: null } });
      return;
    }

    res.json({ lesson });
  } catch (error) {
    console.error('Get lesson error:', error);
    res.status(500).json({ error: 'Failed to get lesson' });
  }
});

// GET /api/messages/daily
router.get('/messages/daily', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    const user = db.findUserById(req.user!.userId);
    const messages = Array.from(db.dailyMessages.values()).filter(m => m.is_active);

    if (messages.length === 0) {
      res.json({ message: null });
      return;
    }

    // Select a "random" message based on the day (deterministic per day)
    const today = new Date();
    const dayOfYear = Math.floor((today.getTime() - new Date(today.getFullYear(), 0, 0).getTime()) / (1000 * 60 * 60 * 24));
    const messageIndex = dayOfYear % messages.length;
    const selectedMessage = messages[messageIndex];

    if (!selectedMessage) {
      res.json({ message: null });
      return;
    }

    // Replace {name} placeholder
    const personalizedContent = selectedMessage.content.replace(/{name}/g, user?.name || 'Friend');

    res.json({
      message: {
        ...selectedMessage,
        content: personalizedContent,
      },
    });
  } catch (error) {
    console.error('Get daily message error:', error);
    res.status(500).json({ error: 'Failed to get daily message' });
  }
});

// GET /api/pages/:slug
router.get('/pages/:slug', (req, res: Response) => {
  try {
    const pages = Array.from(db.pages.values());
    const page = pages.find(p => p.slug === req.params.slug && p.is_published);

    if (!page) {
      res.status(404).json({ error: 'Page not found' });
      return;
    }

    res.json({ page });
  } catch (error) {
    console.error('Get page error:', error);
    res.status(500).json({ error: 'Failed to get page' });
  }
});

// GET /api/pricing
router.get('/pricing', (req, res: Response) => {
  try {
    res.json({ pricing: db.pricingConfig });
  } catch (error) {
    console.error('Get pricing error:', error);
    res.status(500).json({ error: 'Failed to get pricing' });
  }
});

// GET /api/settings - Public endpoint for app settings (card visibility, trial days)
router.get('/settings', (req, res: Response) => {
  try {
    res.json({ settings: db.getAppSettings() });
  } catch (error) {
    console.error('Get settings error:', error);
    res.status(500).json({ error: 'Failed to get settings' });
  }
});

export default router;
