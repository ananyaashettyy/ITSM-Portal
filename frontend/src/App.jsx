import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import './App.css'
import './knowledge.css'
import './analytics.css'
import ProtectedRoute from './components/ProtectedRoute'
import CreateTicket from './pages/CreateTicket'
import Dashboard from './pages/Dashboard'
import Login from './pages/Login'
import CreateKnowledgeArticle from './pages/CreateKnowledgeArticle'
import Analytics from './pages/Analytics'
import KnowledgeArticle from './pages/KnowledgeArticle'
import KnowledgeBase from './pages/KnowledgeBase'
import Register from './pages/Register'
import TicketDetails from './pages/TicketDetails'
import Tickets from './pages/Tickets'
import Users from './pages/Users'
import Reports from './pages/Reports'
import AuditLogs from './pages/AuditLogs'

function Private({ children, allowedRoles }) {
  return <ProtectedRoute allowedRoles={allowedRoles}>{children}</ProtectedRoute>
}

function App() {
  return <BrowserRouter><Routes><Route path="/login" element={<Login />} /><Route path="/register" element={<Register />} /><Route path="/dashboard" element={<Private><Dashboard /></Private>} /><Route path="/tickets" element={<Private><Tickets /></Private>} /><Route path="/tickets/new" element={<Private><CreateTicket /></Private>} /><Route path="/analytics" element={<Private allowedRoles={['ADMIN', 'AGENT']}><Analytics /></Private>} /><Route path="/reports" element={<Private allowedRoles={['ADMIN', 'AGENT']}><Reports /></Private>} /><Route path="/knowledge" element={<Private><KnowledgeBase /></Private>} /><Route path="/knowledge/new" element={<Private allowedRoles={['ADMIN', 'AGENT']}><CreateKnowledgeArticle /></Private>} /><Route path="/knowledge/:id" element={<Private><KnowledgeArticle /></Private>} /><Route path="/users" element={<Private allowedRoles={['ADMIN']}><Users /></Private>} /><Route path="/audit" element={<Private allowedRoles={['ADMIN']}><AuditLogs /></Private>} /><Route path="/tickets/:id" element={<Private><TicketDetails /></Private>} /><Route path="/" element={<Navigate to="/dashboard" replace />} /><Route path="*" element={<Navigate to="/dashboard" replace />} /></Routes></BrowserRouter>
}

export default App
