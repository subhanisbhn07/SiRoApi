import { Router, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../data/database';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import type { Receipt } from '../types';

const router = Router();

// GET /api/receipts
router.get('/', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    const receipts = db.getReceiptsByUserId(req.user!.userId);
    const sortedReceipts = receipts.sort((a, b) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

    const receiptsWithGoals = sortedReceipts.map(r => ({
      ...r,
      goal: db.goals.get(r.goal_id),
    }));

    res.json({ receipts: receiptsWithGoals });
  } catch (error) {
    console.error('Get receipts error:', error);
    res.status(500).json({ error: 'Failed to get receipts' });
  }
});

// POST /api/receipts
router.post('/', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    const { goal_id } = req.body;

    if (!goal_id) {
      res.status(400).json({ error: 'Goal ID is required' });
      return;
    }

    const goal = db.goals.get(goal_id);
    if (!goal) {
      res.status(404).json({ error: 'Goal not found' });
      return;
    }

    if (goal.user_id !== req.user!.userId) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    if (goal.status !== 'achieved') {
      res.status(400).json({ error: 'Goal must be achieved to generate receipt' });
      return;
    }

    // Check if receipt already exists for this goal
    const existingReceipts = db.getReceiptsByUserId(req.user!.userId);
    const existingReceipt = existingReceipts.find(r => r.goal_id === goal_id);
    if (existingReceipt) {
      res.status(409).json({ error: 'Receipt already exists for this goal', receipt: existingReceipt });
      return;
    }

    // Calculate stats
    const user = db.findUserById(req.user!.userId);
    const signsFound = db.getUserSignsByUserId(req.user!.userId);
    const moodEntries = db.getMoodEntriesByUserId(req.user!.userId);
    const journalEntries = db.getJournalEntriesByUserId(req.user!.userId);

    const daysOnRoad = user ? Math.ceil((new Date().getTime() - new Date(user.created_at).getTime()) / (1000 * 60 * 60 * 24)) : 1;
    const sessionsCompleted = moodEntries.length + journalEntries.length;
    const bestStreak = user?.streak_days || 0;

    // Calculate "probability beaten" (fun stat)
    const probabilityBeaten = Math.min(99.9, 50 + (signsFound.length * 2) + (sessionsCompleted * 0.5) + (bestStreak * 3));

    const receipt: Receipt = {
      id: uuidv4(),
      user_id: req.user!.userId,
      goal_id,
      days_on_road: daysOnRoad,
      signs_logged: signsFound.length,
      sessions_completed: sessionsCompleted,
      best_streak: bestStreak,
      probability_beaten: Math.round(probabilityBeaten * 10) / 10,
      created_at: new Date(),
    };

    db.receipts.set(receipt.id, receipt);

    res.status(201).json({
      receipt: {
        ...receipt,
        goal,
        user_name: user?.name,
      },
    });
  } catch (error) {
    console.error('Create receipt error:', error);
    res.status(500).json({ error: 'Failed to create receipt' });
  }
});

// GET /api/receipts/:id
router.get('/:id', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    const receipt = db.receipts.get(req.params.id);

    if (!receipt) {
      res.status(404).json({ error: 'Receipt not found' });
      return;
    }

    if (receipt.user_id !== req.user!.userId) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    const goal = db.goals.get(receipt.goal_id);
    const user = db.findUserById(receipt.user_id);

    res.json({
      receipt: {
        ...receipt,
        goal,
        user_name: user?.name,
      },
    });
  } catch (error) {
    console.error('Get receipt error:', error);
    res.status(500).json({ error: 'Failed to get receipt' });
  }
});

export default router;
