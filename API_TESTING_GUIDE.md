# API Testing Guide for Job Application Feature

## Quick Test with curl

### 1. Login First (Get Token)
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "password123"
  }'
```

Copy the `token` from the response.

### 2. Apply for a Job
Replace `<JWT_TOKEN>` with the token from step 1:

```bash
curl -X POST http://localhost:3000/api/jobs/apply \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  -d '{
    "jobId": 1
  }'
```

Expected Success Response:
```json
{
  "success": true,
  "message": "Application submitted successfully!",
  "data": {
    "id": 1,
    "job_id": 1,
    "alumni_id": 3,
    "application_status": "pending"
  }
}
```

Expected Error Response (If Already Applied):
```json
{
  "success": false,
  "message": "You have already applied to this job."
}
```

### 3. Get Your Applications
```bash
curl http://localhost:3000/api/jobs/applications/my \
  -H "Authorization: Bearer <JWT_TOKEN>"
```

Expected Response:
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "job_id": 1,
      "alumni_id": 3,
      "application_status": "pending",
      "applied_at": "2026-03-25T10:30:00.000Z",
      "title": "Senior Developer",
      "company": "Tech Corp",
      "location": "San Francisco",
      "description": "We are looking for..."
    }
  ]
}
```

### 4. Get Applications for a Specific Job
```bash
curl http://localhost:3000/api/jobs/1/applications \
  -H "Authorization: Bearer <JWT_TOKEN>"
```

Expected Response:
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "job_id": 1,
      "alumni_id": 3,
      "application_status": "pending",
      "applied_at": "2026-03-25T10:30:00.000Z",
      "name": "John Doe",
      "email": "johndoe@example.com",
      "graduation_year": 2020,
      "company": "Current Corp",
      "job_title": "Software Engineer"
    }
  ]
}
```

## Testing in Browser Console

If you're logged in on the jobs.html page, you can test directly in the browser console:

```javascript
// Apply for job with ID 1
await JobService.apply(1)
  .then(response => console.log('Success:', response))
  .catch(error => console.error('Error:', error));

// Get all your applications
await JobService.getMyApplications()
  .then(response => console.log('Your Applications:', response))
  .catch(error => console.error('Error:', error));
```

## Testing Steps

1. Start the backend: `npm start` in the backend directory
2. Open http://localhost:3000
3. Login with valid credentials
4. Navigate to Jobs page
5. Click "Apply Now" on a job
6. Verify:
   - Button disables during submission
   - Success alert appears
   - Button shows "Applied" in green
7. Try applying again to same job - should show error alert

## Troubleshooting

### Error: "You have already applied to this job"
- This is expected if you've already applied. Use a different job or clear the application from the database.

### Error: "Job not found"
- Make sure the jobId exists in the database. Check available jobs first.

### Error: "Authorization header missing"
- Make sure you're logged in and the JWT token is in localStorage.

### Error: "Database connection failed"
- Check that MySQL is running and the alumni_db database exists
- Verify the database schema includes the job_applications table

## Database Check

To verify the database schema is correct, run:

```sql
DESCRIBE job_applications;
```

Should show:
```
+---------------------+-----------+
| Field               | Type      |
+---------------------+-----------+
| id                  | int       |
| job_id              | int       |
| alumni_id           | int       |
| application_status  | varchar   |
| applied_at          | timestamp |
+---------------------+-----------+
```

---

**All endpoints are now ready for production testing!**
