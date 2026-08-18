import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import TicketCard from '../components/TicketCard'
import { getTickets } from '../services/api'

const priorityOrder = { CRITICAL: 1, HIGH: 2, MEDIUM: 3, LOW: 4 }

function Tickets() {
  const user = JSON.parse(localStorage.getItem('user') || 'null')
  const [tickets, setTickets] = useState([])
  const [search, setSearch] = useState('')
  const [priority, setPriority] = useState('ALL')
  const [status, setStatus] = useState('ALL')
  const [category, setCategory] = useState('ALL')
  const [sortBy, setSortBy] = useState('newest')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => { getTickets().then(setTickets).catch((requestError) => setError(requestError.message)).finally(() => setLoading(false)) }, [])

  const visibleTickets = useMemo(() => {
    const filtered = tickets.filter((ticket) => {
      const text = `${ticket.title} ${ticket.category} ${ticket.id} ${ticket.requester_name || ''} ${ticket.agent_name || ''}`.toLowerCase()
      return text.includes(search.toLowerCase()) && (priority === 'ALL' || ticket.priority === priority) && (status === 'ALL' || ticket.status === status) && (category === 'ALL' || ticket.category === category)
    })
    return filtered.sort((first, second) => {
      if (sortBy === 'priority') return priorityOrder[first.priority] - priorityOrder[second.priority]
      if (sortBy === 'sla') return (first.sla_deadline ? new Date(first.sla_deadline).getTime() : Infinity) - (second.sla_deadline ? new Date(second.sla_deadline).getTime() : Infinity)
      return new Date(second.created_at).getTime() - new Date(first.created_at).getTime()
    })
  }, [tickets, search, priority, status, category, sortBy])

  return <><Navbar /><main className="app-shell"><section className="page-heading"><div><p className="eyebrow">{user?.role === 'USER' ? 'My workspace' : user?.role === 'AGENT' ? 'Assigned queue' : 'Operations queue'}</p><h1>{user?.role === 'USER' ? 'My tickets' : user?.role === 'AGENT' ? 'Assigned tickets' : 'All tickets'}</h1><p className="muted">Showing {visibleTickets.length} of {tickets.length} {tickets.length === 1 ? 'incident' : 'incidents'}</p></div><Link className="button button-primary" to="/tickets/new"><span>+</span> New incident</Link></section>{error && <div className="alert alert-error">{error}</div>}<section className="content-panel"><div className="filter-bar operations-filters"><label className="search-field"><span>⌕</span><input aria-label="Search tickets" placeholder="Search tickets…" value={search} onChange={(event) => setSearch(event.target.value)} /></label><select value={priority} onChange={(event) => setPriority(event.target.value)} aria-label="Filter by priority"><option value="ALL">All priorities</option><option value="CRITICAL">Critical</option><option value="HIGH">High</option><option value="MEDIUM">Medium</option><option value="LOW">Low</option></select><select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter by status"><option value="ALL">All statuses</option><option value="OPEN">Open</option><option value="TRIAGED">Triaged</option><option value="ASSIGNED">Assigned</option><option value="IN_PROGRESS">In progress</option><option value="NEEDS_INFORMATION">Needs information</option><option value="RESOLVED">Resolved</option><option value="CLOSED">Closed</option></select><select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter by category"><option value="ALL">All categories</option><option value="NETWORK">Network</option><option value="HARDWARE">Hardware</option><option value="SOFTWARE">Software</option><option value="ACCESS">Access</option><option value="OTHER">Other</option></select><select value={sortBy} onChange={(event) => setSortBy(event.target.value)} aria-label="Sort tickets"><option value="newest">Newest</option><option value="priority">Highest priority</option><option value="sla">SLA deadline</option></select></div>{loading ? <div className="loading-state">Loading tickets…</div> : visibleTickets.length ? <div className="ticket-table">{visibleTickets.map((ticket) => <TicketCard ticket={ticket} key={ticket.id} />)}</div> : <div className="empty-state"><span className="empty-icon">⌁</span><h3>{tickets.length ? 'No matching tickets' : 'No tickets yet'}</h3><p>{tickets.length ? 'Try changing your filters or search terms.' : 'Report an incident and your support team will take it from there.'}</p>{!tickets.length && <Link className="button button-secondary" to="/tickets/new">Report an incident</Link>}</div>}</section></main></>
}

export default Tickets
