import { Router, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../data/database';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import type { Goal } from '../types';

const router = Router();

// GET /api/goals
router.get('/', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    const goals = db.getGoalsByUserId(req.user!.userId);
    const sortedGoals = goals.sort((a, b) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

    // Optional status filter
    const { status } = req.query;
    let filtered = sortedGoals;
    if (status) {
      filtered = sortedGoals.filter(g => g.status === status);
    }

    res.json({ goals: filtered });
  } catch (error) {
    console.error('Get goals error:', error);
    res.status(500).json({ error: 'Failed to get goals' });
  }
});

// POST /api/goals
router.post('/', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    const { title, category } = req.body;

    if (!title || title.trim().length === 0) {
      res.status(400).json({ error: 'Title is required' });
      return;
    }

    const goal: Goal = {
      id: uuidv4(),
      user_id: req.user!.userId,
      title: title.trim(),
      category: category || 'general',
      status: 'active',
      achieved_at: null,
      created_at: new Date(),
    };

    db.goals.set(goal.id, goal);

    res.status(201).json({ goal });
  } catch (error) {
    console.error('Create goal error:', error);
    res.status(500).json({ error: 'Failed to create goal' });
  }
});

// PATCH /api/goals/:id
router.patch('/:id', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    const goal = db.goals.get(req.params.id);

    if (!goal) {
      res.status(404).json({ error: 'Goal not found' });
      return;
    }

    if (goal.user_id !== req.user!.userId) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    const { title, category, status } = req.body;

    if (title) goal.title = title.trim();
    if (category) goal.category = category;
    if (status && ['active', 'achieved', 'abandoned'].includes(status)) {
      goal.status = status;
      if (status === 'achieved') {
        goal.achieved_at = new Date();
      }
    }

    db.goals.set(goal.id, goal);

    // If goal was achieved, award sparks
    if (status === 'achieved') {
      const user = db.findUserById(req.user!.userId);
      if (user) {
        user.sparks += 50;
        user.lantern_health = Math.min(100, user.lantern_health + 10);
        user.updated_at = new Date();
        db.users.set(user.id, user);
      }
    }

    res.json({ 
      goal,
      ...(status === 'achieved' && { rewards: { sparks: 50, lantern_health: 10 } }),
    });
  } catch (error) {
    console.error('Update goal error:', error);
    res.status(500).json({ error: 'Failed to update goal' });
  }
});

// DELETE /api/goals/:id
router.delete('/:id', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    const goal = db.goals.get(req.params.id);

    if (!goal) {
      res.status(404).json({ error: 'Goal not found' });
      return;
    }

    if (goal.user_id !== req.user!.userId) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    db.goals.delete(goal.id);

    res.json({ message: 'Goal deleted' });
  } catch (error) {
    console.error('Delete goal error:', error);
    res.status(500).json({ error: 'Failed to delete goal' });
  }
});

export default router;
