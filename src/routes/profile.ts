import { Router, Response } from 'express';
import { db } from '../data/database';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /api/profile
router.get('/', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    const user = db.findUserById(req.user!.userId);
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
    console.error('Get profile error:', error);
    res.status(500).json({ error: 'Failed to get profile' });
  }
});

// PATCH /api/profile
router.patch('/', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    const user = db.findUserById(req.user!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const { name } = req.body;
    if (name) {
      user.name = name;
    }
    user.updated_at = new Date();
    db.users.set(user.id, user);

    res.json({
      id: user.id,
      email: user.email,
      name: user.name,
      updated_at: user.updated_at,
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

export default router;
