const AlumniModel = require('../models/AlumniModel');

const getOwnProfile = async (req, res, next) => {
  try {
    const id = req.user.id;
    const patient = await AlumniModel.findById(id);
    if (!patient) return res.status(404).json({ success: false, message: 'Alumni not found.' });
    res.json({ success: true, data: patient });
  } catch (error) {
    next(error);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const id = req.user.id;
    const data = req.body;
    const updated = await AlumniModel.updateById(id, data);
    res.json({ success: true, data: updated, message: 'Profile updated successfully.' });
  } catch (error) {
    next(error);
  }
};

const listAlumni = async (req, res, next) => {
  try {
    const { name, graduation_year, location, company } = req.query;
    const alumni = await AlumniModel.getAll({ name, graduation_year, location, company });
    res.json({ success: true, data: alumni });
  } catch (error) {
    next(error);
  }
};

const getAlumniById = async (req, res, next) => {
  try {
    const alumni = await AlumniModel.findById(req.params.id);
    if (!alumni) {
      return res.status(404).json({ success: false, message: 'Alumni not found.' });
    }
    res.json({ success: true, data: alumni });
  } catch (error) {
    next(error);
  }
};

const deleteAlumni = async (req, res, next) => {
  try {
    const deleted = await AlumniModel.deleteById(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: 'Alumni not found.' });
    res.json({ success: true, message: 'Alumni deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getOwnProfile, updateProfile, listAlumni, getAlumniById, deleteAlumni };
