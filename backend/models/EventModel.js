const pool = require('../config/db');

const EventModel = {
  getAll: async () => {
    console.log('EventModel.getAll() called');
    const query = 'SELECT id, title, description, event_date, time, location, type, created_at FROM events ORDER BY event_date DESC';
    console.log('Executing query:', query);
    
    const [rows] = await pool.query(query);
    console.log('getAll result:', JSON.stringify(rows, null, 2));
    return rows;
  },

  getByType: async (type) => {
    console.log('EventModel.getByType() called with type:', type);
    const query = 'SELECT id, title, description, event_date, time, location, type, created_at FROM events WHERE type = ? ORDER BY event_date DESC';
    console.log('Executing query:', query, 'with type:', type);
    
    const [rows] = await pool.query(query, [type]);
    console.log('getByType result:', JSON.stringify(rows, null, 2));
    return rows;
  },

  create: async (event) => {
    console.log('=== EVENT MODEL CREATE ===');
    console.log('Received event object:', JSON.stringify(event, null, 2));
    
    const query = 'INSERT INTO events (title, description, event_date, time, location, type) VALUES (?, ?, ?, ?, ?, ?)';
    const values = [event.title, event.description, event.event_date, event.time, event.location, event.type];
    
    console.log('SQL Query:', query);
    console.log('Values to insert:', JSON.stringify(values, null, 2));
    
    try {
      const [result] = await pool.query(query, values);
      console.log('Insert result:', result);
      
      const createdEvent = { id: result.insertId, ...event };
      console.log('Created event object returned:', JSON.stringify(createdEvent, null, 2));
      return createdEvent;
    } catch (error) {
      console.error('Database insert error:', error);
      throw error;
    }
  },

  findById: async (id) => {
    const [rows] = await pool.query('SELECT * FROM events WHERE id = ?', [id]);
    return rows[0];
  },

  updateById: async (id, event) => {
    await pool.query('UPDATE events SET title = ?, description = ?, event_date = ?, time = ?, location = ?, type = ?, updated_at = NOW() WHERE id = ?', [event.title, event.description, event.event_date, event.time, event.location, event.type, id]);
    return EventModel.findById(id);
  },

  deleteById: async (id) => {
    const [result] = await pool.query('DELETE FROM events WHERE id = ?', [id]);
    return result.affectedRows === 1;
  },
};

module.exports = EventModel;
