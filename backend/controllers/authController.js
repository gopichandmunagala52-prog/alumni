const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const AlumniModel = require('../models/AlumniModel');

const generateToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '8h' });
};

const register = async (req, res, next) => {
  try {
    const { name, email, password, user_type, graduation_year, year_of_studying, student_id, alumni_id, company, job_title, location, bio } = req.body;
    
    console.log('Register request received:');
    console.log('  name:', name);
    console.log('  email:', email);
    console.log('  user_type:', user_type);
    console.log('  student_id:', student_id);
    console.log('  alumni_id:', alumni_id);
    console.log('  graduation_year:', graduation_year);
    console.log('  year_of_studying:', year_of_studying);
    
    if (!name || !email || !password || !user_type) {
      return res.status(400).json({ success: false, message: 'Name, email, password and user_type are required.' });
    }

    // Validate alumni_id for Alumni accounts
    if (user_type === 'Alumni') {
      if (!alumni_id) {
        return res.status(400).json({ success: false, message: 'Alumni ID is required for Alumni accounts.' });
      }
      if (!alumni_id.startsWith('AL')) {
        return res.status(400).json({ success: false, message: 'Alumni ID must start with "AL".' });
      }
      
      // Check if alumni_id is already registered
      const existingAlumni = await AlumniModel.findByAlumniId(alumni_id);
      if (existingAlumni) {
        return res.status(409).json({ success: false, message: 'This Alumni ID is already registered.' });
      }
    }

    // Validate student_id for Current Student accounts
    if (user_type === 'Current Student') {
      if (!student_id) {
        return res.status(400).json({ success: false, message: 'Student ID is required for Current Student accounts.' });
      }
      if (!student_id.startsWith('ST')) {
        return res.status(400).json({ success: false, message: 'Student ID must start with "ST".' });
      }
      
      // Check if student_id is already registered
      const existingStudent = await AlumniModel.findByStudentId(student_id);
      if (existingStudent) {
        return res.status(409).json({ success: false, message: 'This Student ID is already registered.' });
      }
    }

    const existing = await AlumniModel.findByEmail(email);
    if (existing) {
      return res.status(409).json({ success: false, message: 'Email already registered.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const created = await AlumniModel.create({ name, email, password: passwordHash, user_type, graduation_year, year_of_studying, student_id, alumni_id, company, job_title, location, bio });
    
    console.log('User created successfully:', { id: created.id, name, email, user_type, student_id, alumni_id });
    
    const token = generateToken({ id: created.id, email });

    res.status(201).json({ success: true, data: { id: created.id, name, email, user_type, graduation_year, year_of_studying, student_id, alumni_id, company, job_title, location, bio }, token });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password, user_type, student_id, alumni_id } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    if (!user_type) {
      return res.status(400).json({ success: false, message: 'Account type is required.' });
    }

    const user = await AlumniModel.findByEmail(email);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    // Validate that the selected account type matches the user's registered type
    if (user.user_type !== user_type) {
      return res.status(401).json({ success: false, message: `Account type mismatch. This account is registered as ${user.user_type}.` });
    }

    // Validate student_id for Current Student accounts
    if (user_type === 'Current Student') {
      if (!student_id) {
        return res.status(400).json({ success: false, message: 'Student ID is required for Current Student accounts.' });
      }
      if (!student_id.startsWith('ST')) {
        return res.status(400).json({ success: false, message: 'Student ID must start with "ST".' });
      }
      if (user.student_id !== student_id) {
        return res.status(401).json({ success: false, message: 'Student ID does not match this account.' });
      }
    }

    // Validate alumni_id for Alumni accounts
    if (user_type === 'Alumni') {
      if (!alumni_id) {
        return res.status(400).json({ success: false, message: 'Alumni ID is required for Alumni accounts.' });
      }
      if (!alumni_id.startsWith('AL')) {
        return res.status(400).json({ success: false, message: 'Alumni ID must start with "AL".' });
      }
      if (user.alumni_id !== alumni_id) {
        return res.status(401).json({ success: false, message: 'Alumni ID does not match this account.' });
      }
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    const token = generateToken({ id: user.id, email: user.email });
    console.log('Login successful:', { id: user.id, email: user.email, user_type: user.user_type, student_id: user.student_id, alumni_id: user.alumni_id });
    return res.json({ success: true, data: { id: user.id, name: user.name, email: user.email, user_type: user.user_type, graduation_year: user.graduation_year, year_of_studying: user.year_of_studying, student_id: user.student_id, alumni_id: user.alumni_id, company: user.company, job_title: user.job_title, location: user.location, bio: user.bio }, token });
  } catch (error) {
    next(error);
  }
};

const forgotPassword = async (req, res, next) => {
  try {
    const { email, newPassword } = req.body;
    if (!email || !newPassword) {
      return res.status(400).json({ success: false, message: 'Email and newPassword are required.' });
    }

    const user = await AlumniModel.findByEmail(email);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Email not found.' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await AlumniModel.passwordUpdate(user.id, passwordHash);
    res.json({ success: true, message: 'Password updated successfully.' });
  } catch (error) {
    next(error);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Current password and new password are required.' });
    }

    const user = await AlumniModel.findById(req.user.id);
    const match = await bcrypt.compare(currentPassword, user.password);
    if (!match) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect.' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await AlumniModel.passwordUpdate(user.id, passwordHash);
    res.json({ success: true, message: 'Password changed successfully.' });
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, forgotPassword, changePassword };
