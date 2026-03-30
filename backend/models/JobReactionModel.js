const pool = require('../config/db');

const JobReactionModel = {
  // Add or update a reaction (like/dislike)
  setReaction: async (jobId, alumniId, reactionType) => {
    const [result] = await pool.query(`
      INSERT INTO job_reactions (job_id, alumni_id, reaction_type)
      VALUES (?, ?, ?)
      ON DUPLICATE KEY UPDATE reaction_type = VALUES(reaction_type), created_at = NOW()
    `, [jobId, alumniId, reactionType]);
    return result;
  },

  // Remove a reaction
  removeReaction: async (jobId, alumniId) => {
    const [result] = await pool.query('DELETE FROM job_reactions WHERE job_id = ? AND alumni_id = ?', [jobId, alumniId]);
    return result.affectedRows > 0;
  },

  // Get reaction counts for a job
  getReactionCounts: async (jobId) => {
    const [rows] = await pool.query(`
      SELECT reaction_type, COUNT(*) as count
      FROM job_reactions
      WHERE job_id = ?
      GROUP BY reaction_type
    `, [jobId]);
    const counts = { like: 0, dislike: 0 };
    rows.forEach(row => {
      counts[row.reaction_type] = row.count;
    });
    return counts;
  },

  // Get user's reaction for a job
  getUserReaction: async (jobId, alumniId) => {
    const [rows] = await pool.query('SELECT reaction_type FROM job_reactions WHERE job_id = ? AND alumni_id = ?', [jobId, alumniId]);
    return rows[0] ? rows[0].reaction_type : null;
  },

  // Get reactions for multiple jobs
  getReactionsForJobs: async (jobIds, alumniId = null) => {
    if (!jobIds.length) return {};

    const placeholders = jobIds.map(() => '?').join(',');
    let query = `
      SELECT job_id, reaction_type, COUNT(*) as count
      FROM job_reactions
      WHERE job_id IN (${placeholders})
      GROUP BY job_id, reaction_type
    `;
    let params = [...jobIds];

    const [countRows] = await pool.query(query, params);

    const reactions = {};
    jobIds.forEach(jobId => {
      reactions[jobId] = { like: 0, dislike: 0, userReaction: null };
    });

    countRows.forEach(row => {
      reactions[row.job_id][row.reaction_type] = row.count;
    });

    if (alumniId) {
      const userQuery = `
        SELECT job_id, reaction_type
        FROM job_reactions
        WHERE job_id IN (${placeholders}) AND alumni_id = ?
      `;
      const [userRows] = await pool.query(userQuery, [...jobIds, alumniId]);
      userRows.forEach(row => {
        reactions[row.job_id].userReaction = row.reaction_type;
      });
    }

    return reactions;
  }
};

module.exports = JobReactionModel;