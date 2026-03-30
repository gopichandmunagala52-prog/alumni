let currentUser = null;
let currentConversationId = null;
let socket = null;

document.addEventListener('DOMContentLoaded', async () => {
  // Get current user
  try {
    currentUser = await AlumniService.me();
  } catch (error) {
    alert('Please login first');
    window.location.href = 'login.html';
    return;
  }

  // Initialize socket
  socket = io('http://localhost:3000');

  // Load conversations
  loadConversations();

  // Check if starting chat with specific user
  const urlParams = new URLSearchParams(window.location.search);
  const otherUserId = urlParams.get('user');
  if (otherUserId) {
    startConversation(otherUserId);
  }

  // Setup event listeners
  setupEventListeners();
});

function setupEventListeners() {
  const messageInput = document.getElementById('message-input');
  const sendBtn = document.getElementById('send-btn');
  const alumniSearch = document.getElementById('alumni-search');
  const newChatBtn = document.getElementById('new-chat-btn');

  sendBtn.addEventListener('click', sendMessage);
  messageInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendMessage();
  });

  // Search functionality
  alumniSearch.addEventListener('input', searchAlumni);
  newChatBtn.addEventListener('click', () => {
    alumniSearch.focus();
  });

  // Socket listeners
  socket.on('connect', () => {
    console.log('Socket connected:', socket.id);
  });

  socket.on('disconnect', () => {
    console.log('Socket disconnected');
  });

  socket.on('newMessage', (message) => {
    console.log('Received new message:', message);
    if (message.conversation_id == currentConversationId) {
      // Only append if it's from someone else (we already show our own with optimistic update)
      if (message.sender_id !== currentUser.id) {
        appendMessage(message);
      }
    }
    // Update conversation list
    loadConversations();
  });

  socket.on('error', (error) => {
    console.error('Socket error:', error);
  });
}

async function loadConversations() {
  try {
    const conversations = await ChatService.getConversations();
    const conversationsList = document.getElementById('conversations-list');
    conversationsList.innerHTML = '';

    conversations.forEach(conv => {
      const otherUserId = conv.participant1_id === currentUser.id ? conv.participant2_id : conv.participant1_id;
      const otherUserName = conv.participant1_id === currentUser.id ? conv.participant2_name : conv.participant1_name;
      const initials = otherUserName.split(' ').map(n => n[0]).join('').toUpperCase();

      const convDiv = document.createElement('div');
      convDiv.className = 'conversation';
      if (conv.id == currentConversationId) convDiv.classList.add('active');
      convDiv.innerHTML = `
        <div class="user-avatar">${initials}</div>
        <div class="user-info">
          <strong>${otherUserName}</strong>
          <p>${conv.last_message || 'No messages yet'}</p>
        </div>
        <button class="delete-conv-btn" data-conv-id="${conv.id}" title="Delete conversation">×</button>
      `;
      convDiv.addEventListener('click', (e) => {
        if (!e.target.classList.contains('delete-conv-btn')) {
          selectConversation(conv.id, otherUserName, initials, convDiv);
        }
      });

      // Delete button handler
      const deleteBtn = convDiv.querySelector('.delete-conv-btn');
      deleteBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        if (confirm(`Delete conversation with ${otherUserName}?`)) {
          try {
            await ChatService.deleteConversation(conv.id);
            await loadConversations();
            if (currentConversationId === conv.id) {
              currentConversationId = null;
              document.getElementById('chat-header').innerHTML = '<p>Select a conversation to start chatting</p>';
              document.getElementById('chat-messages').innerHTML = '';
              document.getElementById('chat-input').style.display = 'none';
            }
          } catch (error) {
            console.error('Error deleting conversation:', error);
            alert('Failed to delete conversation');
          }
        }
      });

      conversationsList.appendChild(convDiv);
    });
  } catch (error) {
    console.error('Error loading conversations:', error);
  }
}

async function selectConversation(conversationId, otherUserName, initials, element) {
  currentConversationId = conversationId;

  // Update active conversation
  document.querySelectorAll('.conversation').forEach(c => c.classList.remove('active'));
  if (element) element.classList.add('active');

  // Update header with delete button
  const header = document.getElementById('chat-header');
  header.innerHTML = `
    <div class="chat-user">
      <div class="user-avatar">${initials}</div>
      <div class="user-details">
        <strong>${otherUserName}</strong>
        <span>Online</span>
      </div>
    </div>
    <button class="delete-chat-btn" data-conv-id="${conversationId}" title="Delete this conversation">×</button>
  `;

  // Add event listener to delete button
  const deleteBtn = header.querySelector('.delete-chat-btn');
  deleteBtn.addEventListener('click', async (e) => {
    e.stopPropagation();
    if (confirm(`Delete conversation with ${otherUserName}?`)) {
      try {
        await ChatService.deleteConversation(conversationId);
        currentConversationId = null;
        await loadConversations();
        header.innerHTML = '<p>Select a conversation to start chatting</p>';
        document.getElementById('chat-messages').innerHTML = '';
        document.getElementById('chat-input').style.display = 'none';
      } catch (error) {
        console.error('Error deleting conversation:', error);
        alert('Failed to delete conversation');
      }
    }
  });

  // Show input
  document.getElementById('chat-input').style.display = 'flex';

  // Load messages
  await loadMessages(conversationId);

  // Join socket room
  socket.emit('joinConversation', conversationId);
}

async function loadMessages(conversationId) {
  try {
    const messages = await ChatService.getMessages(conversationId);
    const messagesDiv = document.getElementById('chat-messages');
    messagesDiv.innerHTML = '';

    messages.forEach(msg => {
      appendMessage(msg);
    });

    // Scroll to bottom
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
  } catch (error) {
    console.error('Error loading messages:', error);
  }
}

function appendMessage(message) {
  const messagesDiv = document.getElementById('chat-messages');
  const messageDiv = document.createElement('div');
  messageDiv.className = message.sender_id === currentUser.id ? 'message sent' : 'message received';
  messageDiv.innerHTML = `
    <div class="message-content">
      <p>${message.content}</p>
      <span class="message-time">${new Date(message.sent_at).toLocaleTimeString()}</span>
    </div>
  `;
  messageDiv.id = `msg-${message.id || 'temp-' + Date.now()}`;
  messagesDiv.appendChild(messageDiv);
  messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

async function sendMessage() {
  const input = document.getElementById('message-input');
  const sendBtn = document.getElementById('send-btn');
  const content = input.value.trim();
  if (!content || !currentConversationId) return;

  // Clear input immediately
  input.value = '';
  input.disabled = true;
  sendBtn.disabled = true;
  const originalBtnText = sendBtn.textContent;
  sendBtn.textContent = 'Sending...';

  // Show message immediately (optimistic update)
  const tempMessage = {
    id: null,
    content: content,
    sender_id: currentUser.id,
    sent_at: new Date().toISOString()
  };
  appendMessage(tempMessage);

  try {
    // Send via socket with callback
    socket.emit('sendMessage', {
      conversationId: currentConversationId,
      content,
      senderId: currentUser.id
    }, (response) => {
      if (!response) {
        console.error('No response from server');
        return;
      }

      if (response.success === false) {
        console.error('Server error:', response.message);
        // Remove the optimistic message
        const tempMsg = document.querySelector(`[id^="msg-temp-"]`);
        if (tempMsg) tempMsg.remove();
        alert('Failed to send message: ' + response.message);
      } else {
        console.log('Message sent successfully:', response.messageId);
      }

      // Re-enable input
      input.disabled = false;
      sendBtn.disabled = false;
      sendBtn.textContent = originalBtnText;
      input.focus();
    });
  } catch (error) {
    console.error('Error sending message:', error);
    input.disabled = false;
    sendBtn.disabled = false;
    sendBtn.textContent = originalBtnText;
    alert('Error sending message. Please try again.');
  }
}

// Function to start new conversation (can be called from directory or elsewhere)
async function startConversation(otherUserId) {
  try {
    const result = await ChatService.startConversation(otherUserId);
    // Reload conversations and select the new one
    await loadConversations();
    // Clear search
    document.getElementById('alumni-search').value = '';
    document.getElementById('search-results').style.display = 'none';
    // You might want to select the new conversation automatically
  } catch (error) {
    console.error('Error starting conversation:', error);
  }
}

// Search for alumni to start new conversation
async function searchAlumni() {
  const searchQuery = document.getElementById('alumni-search').value.trim().toLowerCase();
  const searchResultsDiv = document.getElementById('search-results');

  if (!searchQuery) {
    searchResultsDiv.style.display = 'none';
    return;
  }

  try {
    const alumni = await AlumniService.list();
    const alumniList = Array.isArray(alumni) ? alumni : (alumni.data || []);

    // Filter alumni based on search query (exclude self)
    const filtered = alumniList.filter(alum =>
      alum.id !== currentUser.id &&
      alum.name.toLowerCase().includes(searchQuery)
    );

    if (filtered.length === 0) {
      searchResultsDiv.innerHTML = '<p class="no-results">No alumni found</p>';
      searchResultsDiv.style.display = 'block';
      return;
    }

    // Display search results
    searchResultsDiv.innerHTML = '';
    filtered.forEach(alum => {
      const initials = alum.name.split(' ').map(n => n[0]).join('').toUpperCase();
      const resultDiv = document.createElement('div');
      resultDiv.className = 'search-result-item';
      resultDiv.innerHTML = `
        <div class="user-avatar">${initials}</div>
        <div class="user-info">
          <strong>${alum.name}</strong>
          <p>${alum.job_title ? alum.job_title + ' at ' + (alum.company || '') : 'No job info'}</p>
        </div>
      `;
      resultDiv.addEventListener('click', () => startConversationWithUser(alum.id));
      searchResultsDiv.appendChild(resultDiv);
    });

    searchResultsDiv.style.display = 'block';
  } catch (error) {
    console.error('Error searching alumni:', error);
    searchResultsDiv.innerHTML = '<p class="error">Error searching alumni</p>';
    searchResultsDiv.style.display = 'block';
  }
}

// Start conversation with selected user
async function startConversationWithUser(otherUserId) {
  try {
    await ChatService.startConversation(otherUserId);
    // Reload conversations
    await loadConversations();
    // Clear search
    document.getElementById('alumni-search').value = '';
    document.getElementById('search-results').style.display = 'none';
  } catch (error) {
    console.error('Error starting conversation:', error);
    alert('Error starting conversation');
  }
}