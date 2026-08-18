const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

const request = async (endpoint, options = {}) => {
  const token = localStorage.getItem('token')
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  })

  const contentType = response.headers.get('content-type') || ''
  const data = contentType.includes('application/json') ? await response.json() : null
  if (!response.ok) {
    if (response.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
    }
    throw new Error(data?.message || 'Something went wrong')
  }
  return data
}

export const loginUser = (data) => request('/auth/login', { method: 'POST', body: JSON.stringify(data) })
export const registerUser = (data) => request('/auth/register', { method: 'POST', body: JSON.stringify(data) })
export const getProfile = () => request('/auth/me')
export const getTickets = (params = {}) => {
  const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== '' && value !== 'ALL'))
  return request(`/tickets${query.toString() ? `?${query.toString()}` : ''}`)
}
export const getTicket = (id) => request(`/tickets/${id}`)
export const getTicketHistory = (id) => request(`/tickets/${id}/history`)
export const getUsers = () => request('/users')
export const getUser = (id) => request(`/users/${id}`)
export const updateUserRole = (id, role) => request(`/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) })
export const updateUserStatus = (id, isActive) => request(`/users/${id}/status`, { method: 'PATCH', body: JSON.stringify({ isActive }) })
export const getAuditLogs = () => request('/audit')
export const getAdminDashboard = () => request('/dashboard/admin')
export const getDashboardStats = () => request('/dashboard/stats')
export const createTicket = (data) => request('/tickets', { method: 'POST', body: JSON.stringify(data) })
export const updateTicketStatus = (id, status, comment) => request(`/tickets/${id}/status`, { method: 'PUT', body: JSON.stringify({ status, comment }) })
export const updateTicketPriority = (id, priority) => request(`/tickets/${id}/priority`, { method: 'PUT', body: JSON.stringify({ priority }) })
export const assignTicket = (id, assigned_to) => request(`/tickets/${id}/assign`, { method: 'PUT', body: JSON.stringify({ assigned_to }) })
export const addTicketComment = (id, comment) => request(`/tickets/${id}/comments`, { method: 'POST', body: JSON.stringify({ comment }) })
export const getNotifications = () => request('/notifications')
export const getUnreadNotificationCount = () => request('/notifications/unread-count')
export const markNotificationRead = (id) => request(`/notifications/${id}/read`, { method: 'PUT' })
export const getKnowledgeArticles = (search = '', options = {}) => {
  const query = new URLSearchParams({ ...(search.trim() ? { search: search.trim() } : {}), ...(options.category && options.category !== 'ALL' ? { category: options.category } : {}), ...(options.sort && options.sort !== 'recent' ? { sort: options.sort } : {}) })
  return request(`/knowledge${query.toString() ? `?${query.toString()}` : ''}`)
}
export const getKnowledgeArticle = (id) => request(`/knowledge/${id}`)
export const createKnowledgeArticle = (data) => request('/knowledge', { method: 'POST', body: JSON.stringify(data) })
export const submitKnowledgeFeedback = (id, isHelpful) => request(`/knowledge/${id}/feedback`, { method: 'POST', body: JSON.stringify({ isHelpful }) })
export const getAnalyticsOverview = (days = 'all') => request(`/analytics/overview${days !== 'all' ? `?days=${encodeURIComponent(days)}` : ''}`)
export const getTicketReport = (params = {}) => {
  const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== '' && value !== 'ALL'))
  return request(`/reports/tickets${query.toString() ? `?${query.toString()}` : ''}`)
}
