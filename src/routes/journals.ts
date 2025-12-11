import { Router, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../data/database';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import type { JournalEntry } from '../types';

const router = Router();

// GET /api/journals
router.get('/', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    const entries = db.getJournalEntriesByUserId(req.user!.userId);
    const sortedEntries = entries.sort((a, b) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

    // Pagination
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const start = (page - 1) * limit;
    const paginatedEntries = sortedEntries.slice(start, start + limit);

    res.json({
      entries: paginatedEntries,
      pagination: {
        page,
        limit,
        total: entries.length,
        total_pages: Math.ceil(entries.length / limit),
      },
    });
  } catch (error) {
    console.error('Get journals error:', error);
    res.status(500).json({ error: 'Failed to get journal entries' });
  }
});

// POST /api/journals
router.post('/', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    const { content, prompt_id, mood_at_time } = req.body;

    if (!content || content.trim().length === 0) {
      res.status(400).json({ error: 'Content is required' });
      return;
    }

    const entry: JournalEntry = {
      id: uuidv4(),
      user_id: req.user!.userId,
      prompt_id: prompt_id || null,
      content: content.trim(),
      mood_at_time: mood_at_time || null,
      created_at: new Date(),
    };

    db.journalEntries.set(entry.id, entry);

    // Award sparks
    const user = db.findUserById(req.user!.userId);
    if (user) {
      user.sparks += 10;
      user.lantern_health = Math.min(100, user.lantern_health + 3);
      user.updated_at = new Date();
      db.users.set(user.id, user);
    }

    res.status(201).json({ 
      entry,
      rewards: { sparks: 10, lantern_health: 3 }
    });
  } catch (error) {
    console.error('Create journal error:', error);
    res.status(500).json({ error: 'Failed to create journal entry' });
  }
});

// GET /api/journals/:id
router.get('/:id', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    const entry = db.journalEntries.get(req.params.id);
    
    if (!entry) {
      res.status(404).json({ error: 'Journal entry not found' });
      return;
    }

    if (entry.user_id !== req.user!.userId) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    res.json({ entry });
  } catch (error) {
    console.error('Get journal error:', error);
    res.status(500).json({ error: 'Failed to get journal entry' });
  }
});

export default router;
