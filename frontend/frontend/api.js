const API_BASE = 'http://localhost:3000/api';

async function apiRequest(path, method = 'GET', body, authRequired = false) {
  const headers = { 'Content-Type': 'application/json' };
  if (authRequired) {
    const token = localStorage.getItem('token');
    if (!token) throw new Error('Not authenticated.');
    headers.Authorization = `Bearer ${token}`;
  }

  console.log('=== API REQUEST ===');
  console.log('Path:', path);
  console.log('Method:', method);
  console.log('Body:', JSON.stringify(body, null, 2));
  console.log('Headers:', headers);

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  console.log('Response status:', res.status);
  const data = await res.json();
  console.log('Response data:', JSON.stringify(data, null, 2));
  
  if (!res.ok) throw new Error(data.message || 'API error');
  return data;
}

const AuthService = {
  register: (payload) => apiRequest('/auth/register', 'POST', payload),
  login: (payload) => apiRequest('/auth/login', 'POST', payload),
  forgotPassword: (payload) => apiRequest('/auth/forgot-password', 'POST', payload),
};

const AlumniService = {
  me: async () => {
    const response = await apiRequest('/alumni/me', 'GET', null, true);
    return response.data ? response.data : response;
  },
  updateMe: async (payload) => {
    const response = await apiRequest('/alumni/me', 'PUT', payload, true);
    return response.data ? response.data : response;
  },
  list: async (filters = {}) => {
    const qs = new URLSearchParams(filters).toString();
    const response = await apiRequest(`/alumni${qs ? '?' + qs : ''}`, 'GET', null, true);
    return response.data ? response.data : response;
  },
};

const EventService = {
  all: () => apiRequest('/events'),
  create: (payload) => apiRequest('/events', 'POST', payload, true),
};

const JobService = {
  all: () => apiRequest('/jobs'),
  create: (payload) => apiRequest('/jobs', 'POST', payload, true),
  update: (id, payload) => apiRequest(`/jobs/${id}`, 'PUT', payload, true),
  delete: (id) => apiRequest(`/jobs/${id}`, 'DELETE', null, true),
  apply: (jobId) => apiRequest('/jobs/apply', 'POST', { jobId }, true),
  getMyApplications: () => apiRequest('/jobs/applications/my', 'GET', null, true),
  getReactions: (jobIds) => apiRequest('/jobs/reactions', 'POST', { jobIds }, true),
  setReaction: (jobId, reactionType) => apiRequest('/jobs/reaction', 'POST', { jobId, reactionType }, true),
};

const ChatService = {
  getConversations: () => apiRequest('/chat/conversations', 'GET', null, true),
  getMessages: (conversationId) => apiRequest(`/chat/conversations/${conversationId}/messages`, 'GET', null, true),
  startConversation: (otherUserId) => apiRequest('/chat/conversations', 'POST', { otherUserId }, true),
  sendMessage: (conversationId, content) => apiRequest('/chat/messages', 'POST', { conversationId, content }, true),
  deleteConversation: (conversationId) => apiRequest(`/chat/conversations/${conversationId}`, 'DELETE', null, true),
};

function setAuth(token) {
  localStorage.setItem('token', token);
}

function logout() {
  localStorage.removeItem('token');
  window.location.href = 'login.html';
}
