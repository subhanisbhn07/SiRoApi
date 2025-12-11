import { Router, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../data/database';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import type { MoodEntry } from '../types';

const router = Router();

// GET /api/moods
router.get('/', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    const entries = db.getMoodEntriesByUserId(req.user!.userId);
    const sortedEntries = entries.sort((a, b) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

    // Optional date filtering
    const { from, to } = req.query;
    let filtered = sortedEntries;
    
    if (from) {
      const fromDate = new Date(from as string);
      filtered = filtered.filter(e => new Date(e.created_at) >= fromDate);
    }
    if (to) {
      const toDate = new Date(to as string);
      filtered = filtered.filter(e => new Date(e.created_at) <= toDate);
    }

    res.json({ entries: filtered });
  } catch (error) {
    console.error('Get moods error:', error);
    res.status(500).json({ error: 'Failed to get mood entries' });
  }
});

// POST /api/moods
router.post('/', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    const { mood, tags, notes } = req.body;

    if (!mood || mood < 1 || mood > 5) {
      res.status(400).json({ error: 'Mood must be between 1 and 5' });
      return;
    }

    const entry: MoodEntry = {
      id: uuidv4(),
      user_id: req.user!.userId,
      mood,
      tags: tags || [],
      notes: notes || null,
      created_at: new Date(),
    };

    db.moodEntries.set(entry.id, entry);

    // Award sparks
    const user = db.findUserById(req.user!.userId);
    if (user) {
      user.sparks += 10;
      user.lantern_health = Math.min(100, user.lantern_health + 2);
      user.updated_at = new Date();
      db.users.set(user.id, user);
    }

    res.status(201).json({ 
      entry,
      rewards: { sparks: 10, lantern_health: 2 }
    });
  } catch (error) {
    console.error('Create mood error:', error);
    res.status(500).json({ error: 'Failed to create mood entry' });
  }
});

// GET /api/moods/stats
router.get('/stats', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    const entries = db.getMoodEntriesByUserId(req.user!.userId);
    
    if (entries.length === 0) {
      res.json({
        total_entries: 0,
        average_mood: 0,
        mood_distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        most_common_tags: [],
      });
      return;
    }

    const moodSum = entries.reduce((sum, e) => sum + e.mood, 0);
    const distribution: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    const tagCounts: Record<string, number> = {};

    entries.forEach(e => {
      distribution[e.mood]++;
      e.tags.forEach(tag => {
        tagCounts[tag] = (tagCounts[tag] || 0) + 1;
      });
    });

    const sortedTags = Object.entries(tagCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([tag, count]) => ({ tag, count }));

    res.json({
      total_entries: entries.length,
      average_mood: Math.round((moodSum / entries.length) * 10) / 10,
      mood_distribution: distribution,
      most_common_tags: sortedTags,
    });
  } catch (error) {
    console.error('Get mood stats error:', error);
    res.status(500).json({ error: 'Failed to get mood stats' });
  }
});

export default router;
