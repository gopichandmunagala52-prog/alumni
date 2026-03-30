const pool = require('../config/db');

const JobModel = {
  getAll: async () => {
    const [rows] = await pool.query(`
      SELECT j.id, j.title, j.company, j.location, j.description, j.application_link, j.posted_at
      FROM jobs j
      ORDER BY j.posted_at DESC
    `);
    return rows;
  },

  create: async (job) => {
    try {
      // Try inserting with posted_by
      const [result] = await pool.query(
        'INSERT INTO jobs (title, company, location, description, application_link, posted_by) VALUES (?, ?, ?, ?, ?, ?)',
        [job.title, job.company, job.location, job.description, job.application_link, job.posted_by]
      );
      return { id: result.insertId, ...job };
    } catch (error) {
      if (error.message.includes('posted_by')) {
        // If posted_by column doesn't exist, insert without it
        const [result] = await pool.query(
          'INSERT INTO jobs (title, company, location, description, application_link) VALUES (?, ?, ?, ?, ?)',
          [job.title, job.company, job.location, job.description, job.application_link]
        );
        return { id: result.insertId, ...job };
      }
      throw error;
    }
  },

  findById: async (id) => {
    const [rows] = await pool.query(`
      SELECT j.id, j.title, j.company, j.location, j.description, j.application_link, j.posted_at, j.updated_at
      FROM jobs j
      WHERE j.id = ?
    `, [id]);
    return rows[0];
  },

  updateById: async (id, job) => {
    await pool.query('UPDATE jobs SET title = ?, company = ?, location = ?, description = ?, application_link = ?, updated_at = NOW() WHERE id = ?', [job.title, job.company, job.location, job.description, job.application_link, id]);
    return JobModel.findById(id);
  },

  deleteById: async (id) => {
    const [result] = await pool.query('DELETE FROM jobs WHERE id = ?', [id]);
    return result.affectedRows === 1;
  },
};

module.exports = JobModel;
