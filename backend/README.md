# Alumni Backend

## Overview
This is a Node.js + Express backend for the Alumni Project. It follows MVC structure:
- `models/` database access
- `controllers/` business logic
- `routes/` HTTP API endpoints
- `middleware/` auth and error handling
- `config/db.js` MySQL Pool connection

## Setup
1. Install dependencies:
   - `cd backend`
   - `npm install`
2. Copy `.env.example` to `.env`, configure MySQL credentials.
3. Create database and tables:
   - `mysql -u root -p < scripts/schema.sql`
4. Start server:
   - `npm run dev` (or `npm start`)
5. API available at `http://localhost:3000`

## Authentication
- `POST /api/auth/register` with JSON {name,email,password,graduation_year,company,job_title,location,bio}
- `POST /api/auth/login` with JSON {email,password}
- `POST /api/auth/forgot-password` with JSON {email,newPassword}

## Alumni Profiles
- `GET /api/alumni/me` (requires `Authorization: Bearer <token>`)
- `PUT /api/alumni/me` (requires token)
- `GET /api/alumni` query params `name`, `graduation_year`, `location`, `company`
- `GET /api/alumni/:id`
- `DELETE /api/alumni/:id`

## Events
- `GET /api/events`
- `POST /api/events` (auth)
- `PUT /api/events/:id` (auth)
- `DELETE /api/events/:id` (auth)

## Jobs
- `GET /api/jobs`
- `POST /api/jobs` (auth)
- `PUT /api/jobs/:id` (auth)
- `DELETE /api/jobs/:id` (auth)
