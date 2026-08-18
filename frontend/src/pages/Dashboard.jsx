import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import TicketCard from '../components/TicketCard'
import { getDashboardStats, getTickets } from '../services/api'

const number = (value) => Number(value || 0)

function Dashboard() {
  const user = JSON.parse(localStorage.getItem('user') || 'null')
  const role = user?.role || 'USER'
  const [stats, setStats] = useState(null)
  const [tickets, setTickets] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([getDashboardStats(), getTickets({ limit: 5 })]).then(([statsData, ticketData]) => { setStats(statsData); setTickets(ticketData.tickets || []) }).catch((requestError) => setError(requestError.message))
  }, [])

  const cards = role === 'ADMIN' ? [
    ['Total tickets', stats?.total_tickets, 'All service desk activity', 'blue'],
    ['Open', stats?.open_tickets, 'Waiting to be handled', 'amber'],
    ['Critical', stats?.critical_tickets, 'High-impact incidents', 'red'],
    ['SLA at risk', stats?.at_risk_tickets, 'Due within one hour', 'amber'],
    ['SLA breached', stats?.breached_tickets, 'Needs immediate attention', 'red'],
  ] : role === 'AGENT' ? [
    ['Assigned tickets', stats?.total_tickets, 'Tickets in your queue', 'blue'],
    ['Assigned', stats?.assigned_tickets, 'Ready to work', 'amber'],
    ['Critical', stats?.critical_tickets, 'High-impact incidents', 'red'],
    ['SLA breached', stats?.breached_tickets, 'Needs immediate attention', 'red'],
  ] : [
    ['My tickets', stats?.total_tickets, 'Created by you', 'blue'],
    ['Open', stats?.open_tickets, 'Needs attention', 'amber'],
    ['In progress', stats?.in_progress_tickets, 'Being handled', 'green'],
    ['Closed', stats?.closed_tickets, 'Completed incidents', 'green'],
  ]

  return <><Navbar /><main className="app-shell"><section className="page-heading welcome-heading"><div><p className="eyebrow">{role === 'ADMIN' ? 'ITSM administration' : role === 'AGENT' ? 'Support operations' : 'Your service desk'}</p><h1>Good morning, {user?.name?.split(' ')[0] || 'there'}.</h1><p className="muted">{role === 'ADMIN' ? 'Monitor service health and keep the support operation moving.' : role === 'AGENT' ? 'Work through the incidents currently assigned to you.' : 'Track your incidents from report to resolution.'}</p></div><span className="role-badge">{role}</span></section>{error && <div className="alert alert-error">{error}</div>}<section className="stats-grid">{cards.map(([label, value, note, color]) => <div className="stat-card" key={label}><span className={`stat-icon ${color}`}>{color === 'green' ? '✓' : color === 'red' ? '!' : color === 'amber' ? '◷' : '◒'}</span><div><span className="stat-label">{label}</span><strong>{stats ? number(value) : '—'}</strong></div><small>{note}</small></div>)}</section><section className="content-panel"><div className="section-heading"><div><h2>{role === 'ADMIN' ? 'All tickets' : role === 'AGENT' ? 'Assigned tickets' : 'My tickets'}</h2><p className="muted">Search, filter, and prioritize from the ticket queue.</p></div><Link className="text-link" to="/tickets">Open queue <span>→</span></Link></div>{tickets.length ? <div className="ticket-table">{tickets.slice(0, 5).map((ticket) => <TicketCard ticket={ticket} key={ticket.id} />)}</div> : <div className="empty-state"><span className="empty-icon">⌁</span><h3>No tickets yet</h3><p>Create an incident to start tracking support work.</p><Link className="button button-secondary" to="/tickets/new">Report an incident</Link></div>}</section><section className="workflow-banner"><div><span className="eyebrow">Operations queue</span><h2>{role === 'ADMIN' ? 'Keep the whole queue healthy.' : 'Every incident has a next step.'}</h2><p>{role === 'ADMIN' ? 'Review SLA risk, assign agents, and keep stakeholders informed.' : 'Capture context, set the right priority, and keep stakeholders informed.'}</p></div><Link className="button button-secondary" to="/tickets">View tickets →</Link></section></main></>
}

export default Dashboard
