const EventModel = require('../models/EventModel');

const getEvents = async (req, res, next) => {
  try {
    console.log('=== GET EVENTS REQUEST ===');
    console.log('Query params:', req.query);
    
    const { type } = req.query;
    let events;
    
    if (type && type !== 'all') {
      console.log('Filtering by type:', type);
      events = await EventModel.getByType(type);
    } else {
      console.log('Getting all events');
      events = await EventModel.getAll();
    }
    
    console.log('Events retrieved:', JSON.stringify(events, null, 2));
    res.json({ success: true, data: events });
  } catch (error) {
    next(error);
  }
};

const createEvent = async (req, res, next) => {
  try {
    console.log('=== CREATE EVENT REQUEST ===');
    console.log('Full request body:', JSON.stringify(req.body, null, 2));
    console.log('Request headers:', req.headers);
    
    const { title, description, event_date, location, type, time } = req.body;
    
    console.log('Extracted fields:');
    console.log('  title:', title);
    console.log('  type:', type);
    console.log('  event_date:', event_date);
    console.log('  time:', time);
    console.log('  location:', location);
    console.log('  description:', description);
    
    if (!title || !event_date) {
      console.log('Validation failed: missing title or event_date');
      return res.status(400).json({ success: false, message: 'Title and event_date required.' });
    }
    
    const eventData = { title, description, event_date, location, type, time };
    console.log('Creating event with data:', JSON.stringify(eventData, null, 2));
    
    const event = await EventModel.create(eventData);
    
    console.log('Event created successfully:', JSON.stringify(event, null, 2));
    res.status(201).json({ success: true, data: event });
  } catch (error) {
    console.error('Error in createEvent:', error);
    next(error);
  }
};

const updateEvent = async (req, res, next) => {
  try {
    const event = await EventModel.updateById(req.params.id, req.body);
    res.json({ success: true, data: event });
  } catch (error) {
    next(error);
  }
};

const deleteEvent = async (req, res, next) => {
  try {
    const ok = await EventModel.deleteById(req.params.id);
    if (!ok) return res.status(404).json({ success: false, message: 'Event not found.' });
    res.json({ success: true, message: 'Event deleted.' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getEvents, createEvent, updateEvent, deleteEvent };
