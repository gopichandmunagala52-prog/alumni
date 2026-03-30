const express = require('express');
const { getConversations, getMessages, startConversation, sendMessage, deleteConversation } = require('../controllers/chatController');
const authenticateToken = require('../middleware/authMiddleware');

const router = express.Router();

// All chat routes require authentication
router.use(authenticateToken);

router.get('/conversations', getConversations);
router.post('/conversations', startConversation);
router.get('/conversations/:conversationId/messages', getMessages);
router.post('/messages', sendMessage);
router.delete('/conversations/:conversationId', deleteConversation);

module.exports = router;