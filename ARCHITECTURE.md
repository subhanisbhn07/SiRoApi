# SignRoad API Architecture

## Overview

SignRoad API is a Node.js + Express backend that powers the SignRoad manifestation platform.

## Tech Stack

- **Runtime:** Node.js 18+
- **Framework:** Express.js with TypeScript
- **Database:** PostgreSQL (Prisma ORM) - using in-memory SQLite for POC
- **Authentication:** JWT (access + refresh tokens)
- **Validation:** Zod

## Repo Structure (Poly-repo)

```
signroad-api/     <- This repo (Backend API)
SR/               <- Consumer frontend (React SPA)
SiRo/             <- Admin panel (React app)
```

## Entities

### User
- id, email, password_hash, name
- lantern_health (0-100), sparks, streak_days
- subscription_status (free_trial, active, cancelled, expired)
- trial_started_at, trial_ends_at
- created_at, updated_at

### MoodEntry
- id, user_id, mood (1-5 scale), tags[], notes
- created_at

### JournalEntry
- id, user_id, prompt_id, content
- mood_at_time, created_at

### Sign (catalog)
- id, name, emoji, description, category
- is_active (admin can enable/disable)

### UserSign (found signs)
- id, user_id, sign_id, context, found_at

### ActiveSign (user's current 3 signs)
- id, user_id, sign_id, activated_at

### Goal (manifestation goals)
- id, user_id, title, category
- status (active, achieved, abandoned)
- achieved_at, created_at

### Receipt (Universe Receipt)
- id, user_id, goal_id
- days_on_road, signs_logged, sessions_completed, best_streak
- probability_beaten, created_at

### AudioLesson (content)
- id, step_number, title, description
- audio_url, duration_seconds
- is_premium, created_at

### DailyMessage
- id, content (with {name} placeholder)
- category, is_active

### Page (CMS pages)
- id, slug, title, content
- is_published, created_at, updated_at

## API Endpoints

### Auth
- POST /api/auth/register - Create account
- POST /api/auth/login - Login, returns JWT tokens
- POST /api/auth/refresh - Refresh access token
- GET /api/auth/me - Get current user profile
- POST /api/auth/logout - Invalidate refresh token

### User Profile
- GET /api/profile - Get user profile with stats
- PATCH /api/profile - Update profile (name, etc.)

### Moods
- GET /api/moods - List mood entries (with date filters)
- POST /api/moods - Create mood entry
- GET /api/moods/stats - Get mood statistics

### Journals
- GET /api/journals - List journal entries (paginated)
- POST /api/journals - Create journal entry
- GET /api/journals/:id - Get single entry

### Signs
- GET /api/signs/catalog - List all sign types
- GET /api/signs/active - Get user's active signs (max 3)
- POST /api/signs/active - Set active signs
- POST /api/signs/found - Log a found sign
- GET /api/signs/history - List found signs

### Goals
- GET /api/goals - List user's goals
- POST /api/goals - Create a goal
- PATCH /api/goals/:id - Update goal (including mark achieved)
- DELETE /api/goals/:id - Delete/abandon goal

### Receipts
- GET /api/receipts - List user's receipts
- POST /api/receipts - Generate receipt (when goal achieved)
- GET /api/receipts/:id - Get single receipt

### Trial
- GET /api/trial - Get trial status
- POST /api/trial/start - Start trial (called at signup)

### Content (public)
- GET /api/lessons - List audio lessons (respects trial/subscription)
- GET /api/lessons/:id - Get single lesson
- GET /api/messages/daily - Get today's personalized message
- GET /api/pages/:slug - Get CMS page content

### Admin Endpoints (requires admin role)
- GET /api/admin/users - List/search users
- GET /api/admin/users/:id - Get user details
- PATCH /api/admin/users/:id - Update user (suspend, change plan)
- GET /api/admin/analytics - Dashboard analytics
- CRUD /api/admin/lessons - Manage audio lessons
- CRUD /api/admin/messages - Manage daily messages
- CRUD /api/admin/signs - Manage sign catalog
- CRUD /api/admin/pages - Manage CMS pages
- GET/PATCH /api/admin/pricing - Manage pricing config

## Authentication Flow

1. User registers/logs in -> receives access_token (15min) + refresh_token (7d)
2. Access token in Authorization header: `Bearer {token}`
3. When access token expires, call /auth/refresh with refresh_token
4. Admin endpoints require user.role === 'admin'

## Data Flows

### Auth Flow
Frontend -> POST /auth/login -> JWT tokens -> Store in localStorage
Frontend -> Include Bearer token in all requests

### Mood/Journal Flow
User logs mood -> POST /api/moods -> Stored in DB -> +10 Sparks
User writes journal -> POST /api/journals -> Stored in DB -> +10 Sparks

### Sign Flow
User views active signs -> GET /api/signs/active
User finds sign -> POST /api/signs/found -> +5 Sparks, +3 Lantern Health
System tracks sign history for receipts

### Goal/Receipt Flow
User creates goal -> POST /api/goals
User marks goal achieved -> PATCH /api/goals/:id {status: 'achieved'}
System generates receipt -> POST /api/receipts (pulls stats from DB)

### Trial Flow
User signs up -> trial_started_at = now, trial_ends_at = now + 7 days
Each request checks trial status
Day 8+ without subscription -> limited access (soft paywall)
