const JobModel = require('../models/JobModel');
const JobApplicationModel = require('../models/JobApplicationModel');
const AlumniModel = require('../models/AlumniModel');

const getJobs = async (req, res, next) => {
  try {
    const jobs = await JobModel.getAll();
    res.json({ success: true, data: jobs });
  } catch (error) {
    next(error);
  }
};

const getJobsAndAlumni = async (req, res, next) => {
  try {
    // Frontend can call this to read all alumni + job opportunities at once.
    const jobs = await JobModel.getAll();
    const alumni = await AlumniModel.getAll();
    res.json({ success: true, data: { alumni, jobs } });
  } catch (error) {
    next(error);
  }
};

const createJob = async (req, res, next) => {
  try {
    // Check if user is alumni
    const user = await AlumniModel.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    
    if (user.user_type === 'Current Student') {
      return res.status(403).json({ success: false, message: 'Only alumni can post jobs.' });
    }
    
    const { title, company, location, description, application_link } = req.body;
    if (!title || !company) {
      return res.status(400).json({ success: false, message: 'Title and company are required.' });
    }
    const job = await JobModel.create({ title, company, location, description, application_link, posted_by: req.user.id });
    console.log('Job created by alumni:', user.name, 'Job ID:', job.id);
    res.status(201).json({ success: true, data: job });
  } catch (error) {
    next(error);
  }
};

const updateJob = async (req, res, next) => {
  try {
    // Check if user is alumni
    const user = await AlumniModel.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    
    if (user.user_type === 'Current Student') {
      return res.status(403).json({ success: false, message: 'Only alumni can update jobs.' });
    }
    
    const { title, company, location, description, application_link } = req.body;
    if (!title || !company) {
      return res.status(400).json({ success: false, message: 'Title and company are required.' });
    }
    const job = await JobModel.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found.' });
    }
    if (job.posted_by && job.posted_by !== req.user.id) {
      return res.status(403).json({ success: false, message: 'You can only edit your own jobs.' });
    }
    const updatedJob = await JobModel.updateById(req.params.id, { title, company, location, description, application_link });
    console.log('Job updated by alumni:', user.name, 'Job ID:', req.params.id);
    res.json({ success: true, data: updatedJob });
  } catch (error) {
    next(error);
  }
};

const deleteJob = async (req, res, next) => {
  try {
    // Check if user is alumni
    const user = await AlumniModel.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    
    if (user.user_type === 'Current Student') {
      return res.status(403).json({ success: false, message: 'Only alumni can delete jobs.' });
    }
    
    const job = await JobModel.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found.' });
    }
    if (job.posted_by && job.posted_by !== req.user.id) {
      return res.status(403).json({ success: false, message: 'You can only delete your own jobs.' });
    }
    const ok = await JobModel.deleteById(req.params.id);
    if (!ok) return res.status(404).json({ success: false, message: 'Job not found.' });
    console.log('Job deleted by alumni:', user.name, 'Job ID:', req.params.id);
    res.json({ success: true, message: 'Job deleted.' });
  } catch (error) {
    next(error);
  }
};

const applyJob = async (req, res, next) => {
  try {
    const { jobId } = req.body;
    const alumniId = req.user.id; // From authMiddleware

    if (!jobId) {
      return res.status(400).json({ success: false, message: 'Job ID is required.' });
    }

    // Check if job exists
    const job = await JobModel.findById(jobId);
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found.' });
    }

    // Check if already applied
    const existingApplication = await JobApplicationModel.findByJobAndAlumni(jobId, alumniId);
    if (existingApplication) {
      return res.status(400).json({ success: false, message: 'You have already applied to this job.' });
    }

    // Create application
    const application = await JobApplicationModel.create({
      job_id: jobId,
      alumni_id: alumniId,
      application_status: 'pending'
    });

    res.status(201).json({ success: true, message: 'Application submitted successfully!', data: application });
  } catch (error) {
    next(error);
  }
};

const getMyApplications = async (req, res, next) => {
  try {
    const alumniId = req.user.id;
    const applications = await JobApplicationModel.getApplicationsByAlumni(alumniId);
    res.json({ success: true, data: applications });
  } catch (error) {
    next(error);
  }
};

const getJobApplications = async (req, res, next) => {
  try {
    const { jobId } = req.params;
    const applications = await JobApplicationModel.getApplicationsByJob(jobId);
    res.json({ success: true, data: applications });
  } catch (error) {
    next(error);
  }
};

const JobReactionModel = require('../models/JobReactionModel');

const getJobReactions = async (req, res, next) => {
  try {
    const { jobIds } = req.body;
    const alumniId = req.user.id;
    if (!jobIds || !Array.isArray(jobIds)) {
      return res.status(400).json({ success: false, message: 'jobIds array is required.' });
    }
    const reactions = await JobReactionModel.getReactionsForJobs(jobIds, alumniId);
    res.json({ success: true, data: reactions });
  } catch (error) {
    next(error);
  }
};

const setJobReaction = async (req, res, next) => {
  try {
    const { jobId, reactionType } = req.body;
    const alumniId = req.user.id;
    if (!jobId || !['like', 'dislike'].includes(reactionType)) {
      return res.status(400).json({ success: false, message: 'Valid jobId and reactionType (like/dislike) are required.' });
    }

    // Check if job exists
    const job = await JobModel.findById(jobId);
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found.' });
    }

    await JobReactionModel.setReaction(jobId, alumniId, reactionType);
    const counts = await JobReactionModel.getReactionCounts(jobId);
    const userReaction = await JobReactionModel.getUserReaction(jobId, alumniId);

    res.json({ success: true, data: { counts, userReaction } });
  } catch (error) {
    next(error);
  }
};

module.exports = { getJobs, getJobsAndAlumni, createJob, updateJob, deleteJob, applyJob, getMyApplications, getJobApplications, getJobReactions, setJobReaction };

