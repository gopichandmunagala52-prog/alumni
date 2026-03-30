const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const path = require('path');
const http = require('http');
const socketIo = require('socket.io');

dotenv.config();

const authRoutes = require('./routes/authRoutes');
const alumniRoutes = require('./routes/alumniRoutes');
const eventRoutes = require('./routes/eventRoutes');
const jobRoutes = require('./routes/jobRoutes');
const chatRoutes = require('./routes/chatRoutes');
const { errorHandler } = require('./middleware/errorMiddleware');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve frontend static files
app.use(express.static(path.join(__dirname, '../frontend/frontend')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/frontend/index.html'));
});

app.use('/api/auth', authRoutes);
app.use('/api/alumni', alumniRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/chat', chatRoutes);

app.use(errorHandler);

// Socket.io for real-time chat
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // Join conversation room
  socket.on('joinConversation', (conversationId) => {
    socket.join(conversationId);
    console.log(`User ${socket.id} joined conversation ${conversationId}`);
  });

  // Handle sending message
  socket.on('sendMessage', async (data, callback) => {
    const { conversationId, content, senderId } = data;
    try {
      const ChatModel = require('./models/ChatModel');
      const messageId = await ChatModel.sendMessage(conversationId, senderId, content);
      
      // Get the message details
      const messages = await ChatModel.getMessages(conversationId, 1, 0);
      const message = messages[0];
      
      // Send acknowledgment back to the sender
      if (callback) {
        callback({ success: true, messageId: messageId, message: message });
      }
      
      // Emit to all users in the conversation
      io.to(conversationId).emit('newMessage', message);
    } catch (error) {
      console.error('Error sending message:', error);
      // Send error back to sender
      if (callback) {
        callback({ success: false, message: error.message });
      }
    }
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Alumni backend listening on http://localhost:${PORT}`);
});