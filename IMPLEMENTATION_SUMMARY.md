# Job Application System - Implementation Summary

## Overview
The "Apply Now" functionality has been successfully implemented for the job opportunities page. Users can now apply for jobs directly from the jobs.html page, and the applications are stored in the database.

## Changes Made

### 1. Database Schema
**File**: `backend/scripts/schema.sql`
- Added new table `job_applications` with the following fields:
  - `id`: Primary key
  - `job_id`: Foreign key to jobs table
  - `alumni_id`: Foreign key to alumni table
  - `application_status`: Status of the application (default: 'pending')
  - `applied_at`: Timestamp of when the application was submitted
  - Unique constraint on (job_id, alumni_id) to prevent duplicate applications

### 2. Backend Model
**File**: `backend/models/JobApplicationModel.js` (NEW)
- Created a new model with the following methods:
  - `create()`: Submit a new job application
  - `findById()`: Find an application by ID
  - `findByJobAndAlumni()`: Check if a user has already applied for a job
  - `getApplicationsByAlumni()`: Get all applications submitted by a user
  - `getApplicationsByJob()`: Get all applications for a specific job
  - `updateStatus()`: Update application status
  - `deleteById()`: Delete an application

### 3. Backend Controller
**File**: `backend/controllers/jobController.js`
- Added three new functions:
  - `applyJob()`: Handle job application submission
    - Validates job exists
    - Checks for duplicate applications
    - Creates new application record
    - Returns success message with application data
  - `getMyApplications()`: Retrieve all applications for the authenticated user
  - `getJobApplications()`: Get all applications for a specific job

### 4. Backend Routes
**File**: `backend/routes/jobRoutes.js`
- Added three new routes:
  - `POST /jobs/apply`: Submit a job application (requires authentication)
  - `GET /jobs/applications/my`: Get user's applications (requires authentication)
  - `GET /jobs/:jobId/applications`: Get applications for a specific job (requires authentication)

**Note**: Routes are ordered to prevent conflicts (specific routes before generic ones)

### 5. Frontend API Service
**File**: `frontend/frontend/api.js`
- Extended `JobService` with two new methods:
  - `apply(jobId)`: Submit a job application
  - `getMyApplications()`: Fetch user's applications

### 6. Frontend UI
**File**: `frontend/frontend/jobs.html`
- Updated the job rendering to include:
  - Job ID attachment to "Apply Now" button via `data-job-id` attribute
  - Event listener for apply button clicks
  - `applyForJob()` function that:
    - Disables button during submission
    - Shows loading state
    - Displays success/error alert
    - Updates button appearance upon success

### 7. Frontend Styling
**File**: `frontend/frontend/jobs.css`
- Added styles for button states:
  - `.apply-btn`: Default state (cyan background)
  - `.apply-btn:hover`: Hover state (darker cyan)
  - `.apply-btn:disabled`: Disabled state (gray)
  - `.apply-btn.applied`: Applied state (green)

## How to Test the Apply Now Feature

### Prerequisites
1. Database must be set up with the new `job_applications` table
2. Backend server running on `http://localhost:3000`
3. User must be logged in with a valid JWT token

### Test Steps

1. **Load Jobs Page**:
   - Navigate to `http://localhost:3000/jobs.html`
   - Jobs should load from the database

2. **Apply for a Job**:
   - Click the "Apply Now" button on any job card
   - You should see:
     - Button text change to "Applying..."
     - Button becomes disabled
     - Success alert appears after request completes
     - Button text changes to "Applied" with green background

3. **Prevent Duplicate Applications**:
   - Try to apply for the same job again
   - Should receive error alert: "You have already applied to this job."

4. **View Your Applications**:
   - Call the API endpoint: `GET /api/jobs/applications/my`
   - Returns all jobs the user has applied for with application details

5. **View Job Applications**:
   - Call the API endpoint: `GET /api/jobs/{jobId}/applications`
   - Returns all alumni who have applied for that specific job

## API Endpoints

### Apply for a Job
```
POST /api/jobs/apply
Headers: {
  "Authorization": "Bearer <token>",
  "Content-Type": "application/json"
}
Body: {
  "jobId": 1
}

Response (Success - 201):
{
  "success": true,
  "message": "Application submitted successfully!",
  "data": {
    "id": 1,
    "job_id": 1,
    "alumni_id": 2,
    "application_status": "pending"
  }
}

Response (Already Applied - 400):
{
  "success": false,
  "message": "You have already applied to this job."
}
```

### Get My Applications
```
GET /api/jobs/applications/my
Headers: {
  "Authorization": "Bearer <token>"
}

Response (200):
{
  "success": true,
  "data": [
    {
      "id": 1,
      "job_id": 1,
      "alumni_id": 2,
      "application_status": "pending",
      "applied_at": "2026-03-25T...",
      "title": "Software Engineer",
      "company": "Tech Corp",
      "location": "San Francisco",
      "description": "..."
    }
  ]
}
```

### Get Job Applications
```
GET /api/jobs/{jobId}/applications
Headers: {
  "Authorization": "Bearer <token>"
}

Response (200):
{
  "success": true,
  "data": [
    {
      "id": 1,
      "job_id": 1,
      "alumni_id": 2,
      "application_status": "pending",
      "applied_at": "2026-03-25T...",
      "name": "John Doe",
      "email": "john@example.com",
      "graduation_year": 2020,
      "company": "Previous Corp",
      "job_title": "Developer"
    }
  ]
}
```

## Files Modified/Created

### Created Files:
- `backend/models/JobApplicationModel.js`

### Modified Files:
- `backend/scripts/schema.sql`
- `backend/controllers/jobController.js`
- `backend/routes/jobRoutes.js`
- `frontend/frontend/api.js`
- `frontend/frontend/jobs.html`
- `frontend/frontend/jobs.css`

## Error Handling

The implementation includes comprehensive error handling:
- Missing jobId in request body
- Non-existent job ID
- Duplicate application attempts
- Authentication failures (handled by authMiddleware)
- Database errors (passed to errorMiddleware)

## Security Features

- All job application endpoints require authentication via JWT token
- User can only view/modify their own applications directly
- Job creators/admins can view applications for their jobs
- Foreign key constraints prevent orphaned records
- Unique constraint prevents duplicate applications per user per job

---

**Status**: ✅ Complete and Ready for Testing
**Backend**: Running on http://localhost:3000
**Database**: Configured with job_applications table
