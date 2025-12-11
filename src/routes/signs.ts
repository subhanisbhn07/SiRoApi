import { Router, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../data/database';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import type { UserSign, ActiveSign } from '../types';

const router = Router();

// GET /api/signs/catalog
router.get('/catalog', (req, res: Response) => {
  try {
    const signs = Array.from(db.signs.values()).filter(s => s.is_active);
    res.json({ signs });
  } catch (error) {
    console.error('Get signs catalog error:', error);
    res.status(500).json({ error: 'Failed to get signs catalog' });
  }
});

// GET /api/signs/active
router.get('/active', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    const activeSigns = db.getActiveSignsByUserId(req.user!.userId);
    const signsWithDetails = activeSigns.map(as => {
      const sign = db.signs.get(as.sign_id);
      return {
        ...as,
        sign,
      };
    });
    res.json({ active_signs: signsWithDetails });
  } catch (error) {
    console.error('Get active signs error:', error);
    res.status(500).json({ error: 'Failed to get active signs' });
  }
});

// POST /api/signs/active
router.post('/active', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    const { sign_ids } = req.body;

    if (!Array.isArray(sign_ids) || sign_ids.length === 0 || sign_ids.length > 3) {
      res.status(400).json({ error: 'Must provide 1-3 sign IDs' });
      return;
    }

    // Validate all sign IDs exist
    for (const signId of sign_ids) {
      if (!db.signs.has(signId)) {
        res.status(400).json({ error: `Invalid sign ID: ${signId}` });
        return;
      }
    }

    // Remove existing active signs
    const existingActive = db.getActiveSignsByUserId(req.user!.userId);
    existingActive.forEach(as => db.activeSigns.delete(as.id));

    // Add new active signs
    const newActiveSigns: ActiveSign[] = sign_ids.map((signId: string) => ({
      id: uuidv4(),
      user_id: req.user!.userId,
      sign_id: signId,
      activated_at: new Date(),
    }));

    newActiveSigns.forEach(as => db.activeSigns.set(as.id, as));

    const signsWithDetails = newActiveSigns.map(as => ({
      ...as,
      sign: db.signs.get(as.sign_id),
    }));

    res.json({ active_signs: signsWithDetails });
  } catch (error) {
    console.error('Set active signs error:', error);
    res.status(500).json({ error: 'Failed to set active signs' });
  }
});

// POST /api/signs/found
router.post('/found', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    const { sign_id, context } = req.body;

    if (!sign_id) {
      res.status(400).json({ error: 'Sign ID is required' });
      return;
    }

    const sign = db.signs.get(sign_id);
    if (!sign) {
      res.status(400).json({ error: 'Invalid sign ID' });
      return;
    }

    const userSign: UserSign = {
      id: uuidv4(),
      user_id: req.user!.userId,
      sign_id,
      context: context || null,
      found_at: new Date(),
    };

    db.userSigns.set(userSign.id, userSign);

    // Award sparks and lantern health
    const user = db.findUserById(req.user!.userId);
    if (user) {
      user.sparks += 5;
      user.lantern_health = Math.min(100, user.lantern_health + 3);
      user.updated_at = new Date();
      db.users.set(user.id, user);
    }

    res.status(201).json({
      found_sign: { ...userSign, sign },
      rewards: { sparks: 5, lantern_health: 3 },
    });
  } catch (error) {
    console.error('Log found sign error:', error);
    res.status(500).json({ error: 'Failed to log found sign' });
  }
});

// GET /api/signs/history
router.get('/history', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    const userSigns = db.getUserSignsByUserId(req.user!.userId);
    const sortedSigns = userSigns.sort((a, b) => 
      new Date(b.found_at).getTime() - new Date(a.found_at).getTime()
    );

    const signsWithDetails = sortedSigns.map(us => ({
      ...us,
      sign: db.signs.get(us.sign_id),
    }));

    res.json({ found_signs: signsWithDetails });
  } catch (error) {
    console.error('Get sign history error:', error);
    res.status(500).json({ error: 'Failed to get sign history' });
  }
});

export default router;
