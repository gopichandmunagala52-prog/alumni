const pool = require('../config/db');

const AlumniModel = {
  create: async (alumni) => {
    console.log('AlumniModel.create called with:', alumni);
    const [result] = await pool.query(
      'INSERT INTO alumni (name, email, password, user_type, year_of_studying, graduation_year, student_id, alumni_id, company, job_title, location, bio) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [alumni.name, alumni.email, alumni.password, alumni.user_type || 'Alumni', alumni.year_of_studying || null, alumni.graduation_year || null, alumni.student_id || null, alumni.alumni_id || null, alumni.company || null, alumni.job_title || null, alumni.location || null, alumni.bio || null]
    );
    console.log('User inserted with ID:', result.insertId);
    return { id: result.insertId, ...alumni };
  },

  findByEmail: async (email) => {
    const [rows] = await pool.query('SELECT * FROM alumni WHERE email = ?', [email]);
    return rows[0];
  },

  findByStudentId: async (student_id) => {
    const [rows] = await pool.query('SELECT * FROM alumni WHERE student_id = ?', [student_id]);
    return rows[0];
  },

  findByAlumniId: async (alumni_id) => {
    const [rows] = await pool.query('SELECT * FROM alumni WHERE alumni_id = ?', [alumni_id]);
    return rows[0];
  },

  findById: async (id) => {
    const [rows] = await pool.query('SELECT id, name, email, password, user_type, year_of_studying, graduation_year, student_id, alumni_id, company, job_title, location, bio, created_at, updated_at FROM alumni WHERE id = ?', [id]);
    return rows[0];
  },

  updateById: async (id, data) => {
    const updates = [];
    const values = [];
    for (const key of ['name', 'graduation_year', 'company', 'job_title', 'location', 'bio']) {
      if (data[key] !== undefined) {
        updates.push(`${key} = ?`);
        values.push(data[key]);
      }
    }
    if (!updates.length) return await AlumniModel.findById(id);
    values.push(id);
    await pool.query(`UPDATE alumni SET ${updates.join(', ')}, updated_at = NOW() WHERE id = ?`, values);
    return AlumniModel.findById(id);
  },

  passwordUpdate: async (id, passwordHash) => {
    await pool.query('UPDATE alumni SET password = ?, updated_at = NOW() WHERE id = ?', [passwordHash, id]);
  },

  getAll: async (filter) => {
    let query = 'SELECT id, name, email, user_type, year_of_studying, graduation_year, student_id, alumni_id, company, job_title, location, bio FROM alumni';
    const where = [];
    const values = [];

    if (filter) {
      if (filter.name) {
        where.push('name LIKE ?');
        values.push(`%${filter.name}%`);
      }
      if (filter.graduation_year) {
        where.push('graduation_year = ?');
        values.push(filter.graduation_year);
      }
      if (filter.location) {
        where.push('location LIKE ?');
        values.push(`%${filter.location}%`);
      }
      if (filter.company) {
        where.push('company LIKE ?');
        values.push(`%${filter.company}%`);
      }
    }

    if (where.length) query += ' WHERE ' + where.join(' AND ');
    const [rows] = await pool.query(query, values);
    return rows;
  },

  deleteById: async (id) => {
    const [result] = await pool.query('DELETE FROM alumni WHERE id = ?', [id]);
    return result.affectedRows === 1;
  },
};

module.exports = AlumniModel;
