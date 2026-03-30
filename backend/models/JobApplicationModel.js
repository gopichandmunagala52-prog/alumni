const pool = require('../config/db');

const JobApplicationModel = {
  create: async (jobApplication) => {
    const [result] = await pool.query(
      'INSERT INTO job_applications (job_id, alumni_id, application_status) VALUES (?, ?, ?)',
      [jobApplication.job_id, jobApplication.alumni_id, 'pending']
    );
    return { id: result.insertId, ...jobApplication };
  },

  findById: async (id) => {
    const [rows] = await pool.query(
      'SELECT id, job_id, alumni_id, application_status, applied_at FROM job_applications WHERE id = ?',
      [id]
    );
    return rows[0];
  },

  findByJobAndAlumni: async (job_id, alumni_id) => {
    const [rows] = await pool.query(
      'SELECT id, job_id, alumni_id, application_status, applied_at FROM job_applications WHERE job_id = ? AND alumni_id = ?',
      [job_id, alumni_id]
    );
    return rows[0];
  },

  getApplicationsByAlumni: async (alumni_id) => {
    const [rows] = await pool.query(
      `SELECT ja.id, ja.job_id, ja.alumni_id, ja.application_status, ja.applied_at,
              j.title, j.company, j.location, j.description
       FROM job_applications ja
       JOIN jobs j ON ja.job_id = j.id
       WHERE ja.alumni_id = ?
       ORDER BY ja.applied_at DESC`,
      [alumni_id]
    );
    return rows;
  },

  getApplicationsByJob: async (job_id) => {
    const [rows] = await pool.query(
      `SELECT ja.id, ja.job_id, ja.alumni_id, ja.application_status, ja.applied_at,
              a.name, a.email, a.graduation_year, a.company, a.job_title
       FROM job_applications ja
       JOIN alumni a ON ja.alumni_id = a.id
       WHERE ja.job_id = ?
       ORDER BY ja.applied_at DESC`,
      [job_id]
    );
    return rows;
  },

  updateStatus: async (id, status) => {
    await pool.query(
      'UPDATE job_applications SET application_status = ? WHERE id = ?',
      [status, id]
    );
    return JobApplicationModel.findById(id);
  },

  deleteById: async (id) => {
    const [result] = await pool.query(
      'DELETE FROM job_applications WHERE id = ?',
      [id]
    );
    return result.affectedRows === 1;
  },
};

module.exports = JobApplicationModel;
