const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const { getOwnProfile, updateProfile, listAlumni, getAlumniById, deleteAlumni } = require('../controllers/alumniController');

router.get('/', authMiddleware, listAlumni);
router.get('/me', authMiddleware, getOwnProfile);
router.put('/me', authMiddleware, updateProfile);
router.get('/:id', authMiddleware, getAlumniById);
router.delete('/:id', authMiddleware, deleteAlumni);

module.exports = router;
