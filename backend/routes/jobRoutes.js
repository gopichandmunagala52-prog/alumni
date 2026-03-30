const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const { getJobs, getJobsAndAlumni, createJob, updateJob, deleteJob, applyJob, getMyApplications, getJobApplications, getJobReactions, setJobReaction } = require('../controllers/jobController');

router.post('/apply', authMiddleware, applyJob);
router.get('/applications/my', authMiddleware, getMyApplications);
router.get('/:jobId/applications', authMiddleware, getJobApplications);
router.post('/reactions', authMiddleware, getJobReactions);
router.post('/reaction', authMiddleware, setJobReaction);
router.get('/', getJobs);
router.get('/overview', getJobsAndAlumni);
router.post('/', authMiddleware, createJob);
router.put('/:id', authMiddleware, updateJob);
router.delete('/:id', authMiddleware, deleteJob);

module.exports = router;
