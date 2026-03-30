const db = require('../config/db');

class ChatModel {
  // Get all conversations for a user
  static async getConversations(userId) {
    const [rows] = await db.execute(`
      SELECT c.id, c.participant1_id, c.participant2_id, c.created_at, c.updated_at,
             a1.name as participant1_name, a2.name as participant2_name,
             (SELECT content FROM messages WHERE conversation_id = c.id ORDER BY sent_at DESC LIMIT 1) as last_message,
             (SELECT sent_at FROM messages WHERE conversation_id = c.id ORDER BY sent_at DESC LIMIT 1) as last_message_time
      FROM conversations c
      JOIN alumni a1 ON c.participant1_id = a1.id
      JOIN alumni a2 ON c.participant2_id = a2.id
      WHERE c.participant1_id = ? OR c.participant2_id = ?
      ORDER BY c.updated_at DESC
    `, [userId, userId]);
    return rows;
  }

  // Get or create conversation between two users
  static async getOrCreateConversation(userId1, userId2) {
    // Ensure userId1 < userId2 for consistency
    if (userId1 > userId2) [userId1, userId2] = [userId2, userId1];

    const [existing] = await db.execute(`
      SELECT id FROM conversations WHERE participant1_id = ? AND participant2_id = ?
    `, [userId1, userId2]);

    if (existing.length > 0) {
      return existing[0].id;
    }

    const [result] = await db.execute(`
      INSERT INTO conversations (participant1_id, participant2_id) VALUES (?, ?)
    `, [userId1, userId2]);

    return result.insertId;
  }

  // Get messages for a conversation
  static async getMessages(conversationId, limit = 50, offset = 0) {
    const conversationIdNum = parseInt(conversationId, 10);
    const limitNum = parseInt(limit, 10);
    const offsetNum = parseInt(offset, 10);

    if (Number.isNaN(conversationIdNum) || Number.isNaN(limitNum) || Number.isNaN(offsetNum)) {
      throw new Error('Invalid conversationId/limit/offset');
    }

    const [rows] = await db.execute(`
      SELECT m.id, m.content, m.sent_at, m.sender_id, a.name as sender_name
      FROM messages m
      JOIN alumni a ON m.sender_id = a.id
      WHERE m.conversation_id = ?
      ORDER BY m.sent_at DESC
      LIMIT ${limitNum} OFFSET ${offsetNum}
    `, [conversationIdNum]);

    return rows.reverse(); // Reverse to show oldest first
  }

  // Send a message
  static async sendMessage(conversationId, senderId, content) {
    const [result] = await db.execute(`
      INSERT INTO messages (conversation_id, sender_id, content) VALUES (?, ?, ?)
    `, [conversationId, senderId, content]);

    // Update conversation updated_at
    await db.execute(`
      UPDATE conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `, [conversationId]);

    return result.insertId;
  }

  // Get conversation participants
  static async getConversationParticipants(conversationId) {
    const [rows] = await db.execute(`
      SELECT participant1_id, participant2_id FROM conversations WHERE id = ?
    `, [conversationId]);
    return rows[0];
  }

  // Delete a conversation and all its messages
  static async deleteConversation(conversationId) {
    const conversationIdNum = parseInt(conversationId, 10);
    if (Number.isNaN(conversationIdNum)) {
      throw new Error('Invalid conversation ID');
    }

    // Delete all messages first
    await db.execute(`
      DELETE FROM messages WHERE conversation_id = ?
    `, [conversationIdNum]);

    // Then delete the conversation
    const [result] = await db.execute(`
      DELETE FROM conversations WHERE id = ?
    `, [conversationIdNum]);

    return result.affectedRows > 0;
  }
}

module.exports = ChatModel;