import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';

import authRoutes from './routes/auth';
import profileRoutes from './routes/profile';
import moodRoutes from './routes/moods';
import journalRoutes from './routes/journals';
import signRoutes from './routes/signs';
import goalRoutes from './routes/goals';
import receiptRoutes from './routes/receipts';
import trialRoutes from './routes/trial';
import contentRoutes from './routes/content';
import adminRoutes from './routes/admin';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8000;

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true,
}));
app.use(morgan('dev'));
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/moods', moodRoutes);
app.use('/api/journals', journalRoutes);
app.use('/api/signs', signRoutes);
app.use('/api/goals', goalRoutes);
app.use('/api/receipts', receiptRoutes);
app.use('/api/trial', trialRoutes);
app.use('/api', contentRoutes);
app.use('/api/admin', adminRoutes);

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`SignRoad API running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log('');
  console.log('Demo credentials:');
  console.log('  Admin: admin@signroad.com / admin123');
  console.log('  User:  demo@signroad.com / demo123');
});

export default app;
