const ChatModel = require('../models/ChatModel');

const getConversations = async (req, res) => {
  try {
    const userId = req.user.id;
    const conversations = await ChatModel.getConversations(userId);
    res.json(conversations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user.id;

    const conversationIdNum = parseInt(conversationId, 10);
    if (Number.isNaN(conversationIdNum)) {
      return res.status(400).json({ message: 'Invalid conversation ID' });
    }

    // Check if user is participant
    const participants = await ChatModel.getConversationParticipants(conversationIdNum);
    if (!participants || (participants.participant1_id !== userId && participants.participant2_id !== userId)) {
      return res.status(403).json({ message: 'Not authorized to view this conversation' });
    }

    const messages = await ChatModel.getMessages(conversationIdNum);
    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const startConversation = async (req, res) => {
  try {
    const otherUserId = parseInt(req.body.otherUserId, 10);
    const userId = req.user.id;

    if (Number.isNaN(otherUserId)) {
      return res.status(400).json({ message: 'Invalid other user ID' });
    }

    if (userId === otherUserId) {
      return res.status(400).json({ message: 'Cannot start conversation with yourself' });
    }

    const conversationId = await ChatModel.getOrCreateConversation(userId, otherUserId);
    res.json({ conversationId });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const sendMessage = async (req, res) => {
  try {
    const { conversationId, content } = req.body;
    const senderId = req.user.id;

    // Check if user is participant
    const participants = await ChatModel.getConversationParticipants(conversationId);
    if (!participants || (participants.participant1_id !== senderId && participants.participant2_id !== senderId)) {
      return res.status(403).json({ message: 'Not authorized to send message in this conversation' });
    }

    const messageId = await ChatModel.sendMessage(conversationId, senderId, content);
    res.json({ messageId });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteConversation = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user.id;

    const conversationIdNum = parseInt(conversationId, 10);
    if (Number.isNaN(conversationIdNum)) {
      return res.status(400).json({ message: 'Invalid conversation ID' });
    }

    // Check if user is participant
    const participants = await ChatModel.getConversationParticipants(conversationIdNum);
    if (!participants || (participants.participant1_id !== userId && participants.participant2_id !== userId)) {
      return res.status(403).json({ message: 'Not authorized to delete this conversation' });
    }

    const deleted = await ChatModel.deleteConversation(conversationIdNum);
    if (!deleted) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    res.json({ message: 'Conversation deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getConversations,
  getMessages,
  startConversation,
  sendMessage,
  deleteConversation,
};