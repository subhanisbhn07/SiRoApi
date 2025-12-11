import { Router, Response } from 'express';
import { db } from '../data/database';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /api/trial
router.get('/', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    const user = db.findUserById(req.user!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const now = new Date();
    let trialStatus = {
      is_on_trial: false,
      trial_started_at: user.trial_started_at,
      trial_ends_at: user.trial_ends_at,
      days_remaining: 0,
      is_expired: false,
      subscription_status: user.subscription_status,
    };

    if (user.subscription_status === 'free_trial' && user.trial_ends_at) {
      const endsAt = new Date(user.trial_ends_at);
      if (now < endsAt) {
        trialStatus.is_on_trial = true;
        trialStatus.days_remaining = Math.ceil((endsAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      } else {
        trialStatus.is_expired = true;
        // Update user status to expired
        user.subscription_status = 'expired';
        user.updated_at = new Date();
        db.users.set(user.id, user);
        trialStatus.subscription_status = 'expired';
      }
    }

    res.json(trialStatus);
  } catch (error) {
    console.error('Get trial status error:', error);
    res.status(500).json({ error: 'Failed to get trial status' });
  }
});

// POST /api/trial/start
router.post('/start', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    const user = db.findUserById(req.user!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    // Check if user already had a trial
    if (user.trial_started_at) {
      res.status(400).json({ error: 'Trial already started', trial_started_at: user.trial_started_at });
      return;
    }

    const trialStart = new Date();
    const trialDays = db.pricingConfig.trial_days;
    const trialEnd = new Date(trialStart.getTime() + trialDays * 24 * 60 * 60 * 1000);

    user.trial_started_at = trialStart;
    user.trial_ends_at = trialEnd;
    user.subscription_status = 'free_trial';
    user.updated_at = new Date();
    db.users.set(user.id, user);

    res.json({
      message: 'Trial started',
      trial_started_at: trialStart,
      trial_ends_at: trialEnd,
      days: trialDays,
    });
  } catch (error) {
    console.error('Start trial error:', error);
    res.status(500).json({ error: 'Failed to start trial' });
  }
});

export default router;
