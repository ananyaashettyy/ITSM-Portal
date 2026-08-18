import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import TicketCard from '../components/TicketCard'
import { getTickets, getUsers } from '../services/api'
import { downloadCsv } from '../utils/exportCsv'

const initialSummary = { total: 0, open: 0, in_progress: 0, resolved: 0, breached: 0 }
const filterOptions = { statuses: [['ALL', 'All statuses'], ['OPEN', 'Open'], ['TRIAGED', 'Triaged'], ['ASSIGNED', 'Assigned'], ['IN_PROGRESS', 'In progress'], ['NEEDS_INFORMATION', 'Needs information'], ['RESOLVED', 'Resolved'], ['CLOSED', 'Closed']], priorities: [['ALL', 'All priorities'], ['CRITICAL', 'Critical'], ['HIGH', 'High'], ['MEDIUM', 'Medium'], ['LOW', 'Low']] }

function Tickets() {
  const user = JSON.parse(localStorage.getItem('user') || 'null')
  const [tickets, setTickets] = useState([])
  const [summary, setSummary] = useState(initialSummary)
  const [agents, setAgents] = useState([])
  const [page, setPage] = useState(1)
  const [meta, setMeta] = useState({ total: 0, totalPages: 1, limit: 10 })
  const [filters, setFilters] = useState({ search: '', priority: 'ALL', status: 'ALL', category: 'ALL', assignment: 'ALL', sort: 'newest' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    if (user?.role === 'ADMIN') getUsers().then((people) => setAgents(people.filter((person) => person.role === 'AGENT' && person.is_active))).catch(() => {})
  }, [user?.role])

  useEffect(() => {
    let active = true
    const timer = setTimeout(() => {
      setLoading(true)
      setError('')
      getTickets({ ...filters, page, limit: 10 }).then((data) => {
        if (!active) return
        setTickets(data.tickets || [])
        setSummary(data.summary || initialSummary)
        setMeta({ total: data.total || 0, totalPages: data.totalPages || 1, limit: data.limit || 10 })
      }).catch((requestError) => { if (active) setError(requestError.message) }).finally(() => { if (active) setLoading(false) })
    }, filters.search ? 250 : 0)
    return () => { active = false; clearTimeout(timer) }
  }, [filters, page, reload])

  const updateFilter = (name, value) => { setPage(1); setFilters((current) => ({ ...current, [name]: value })) }
  const exportTickets = () => downloadCsv('tickets.csv', tickets.map((ticket) => ({ id: ticket.id, title: ticket.title, category: ticket.category, priority: ticket.priority, status: ticket.status, requester: ticket.requester_name || '', assignee: ticket.agent_name || 'Unassigned', sla_deadline: ticket.sla_deadline || '', created_at: ticket.created_at })))
  const pageNumbers = useMemo(() => Array.from({ length: Math.min(5, meta.totalPages) }, (_, index) => Math.max(1, Math.min(meta.totalPages - 4, page - 2)) + index).filter((value) => value >= 1 && value <= meta.totalPages), [page, meta.totalPages])
  const cards = [['All tickets', summary.total, 'Matching your filters', 'blue'], ['Open', summary.open, 'Needs attention', 'amber'], ['In progress', summary.in_progress, 'Being worked', 'green'], ['Resolved', summary.resolved, 'Resolved or closed', 'green'], ['SLA breached', summary.breached, 'Active tickets overdue', 'red']]

  return <><Navbar /><main className="app-shell"><section className="page-heading"><div><p className="eyebrow">{user?.role === 'USER' ? 'My workspace' : user?.role === 'AGENT' ? 'Assigned queue' : 'Operations queue'}</p><h1>{user?.role === 'USER' ? 'My tickets' : user?.role === 'AGENT' ? 'Assigned tickets' : 'All tickets'}</h1><p className="muted">{meta.total} {meta.total === 1 ? 'incident' : 'incidents'} match your current view.</p></div><div className="heading-actions"><button className="button button-secondary" type="button" onClick={exportTickets} disabled={!tickets.length}>Export CSV</button><Link className="button button-primary" to="/tickets/new"><span>+</span> New incident</Link></div></section>{error && <div className="alert alert-error">Unable to load tickets. <button className="text-link retry-button" type="button" onClick={() => setReload((value) => value + 1)}>Retry</button></div>}<section className="ticket-count-cards">{cards.map(([label, value, note, color]) => <div className={`analytics-card ${color}`} key={label}><span>{label}</span><strong>{value}</strong><small>{note}</small></div>)}</section><section className="content-panel"><div className="filter-bar operations-filters"><label className="search-field"><span>⌕</span><input aria-label="Search tickets" placeholder="Search title, description, ID, requester…" value={filters.search} onChange={(event) => updateFilter('search', event.target.value)} /></label><select value={filters.priority} onChange={(event) => updateFilter('priority', event.target.value)} aria-label="Filter by priority">{filterOptions.priorities.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select><select value={filters.status} onChange={(event) => updateFilter('status', event.target.value)} aria-label="Filter by status">{filterOptions.statuses.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select><select value={filters.category} onChange={(event) => updateFilter('category', event.target.value)} aria-label="Filter by category"><option value="ALL">All categories</option><option value="NETWORK">Network</option><option value="HARDWARE">Hardware</option><option value="SOFTWARE">Software</option><option value="ACCESS">Access</option><option value="OTHER">Other</option></select>{user?.role === 'ADMIN' && <select value={filters.assignment} onChange={(event) => updateFilter('assignment', event.target.value)} aria-label="Filter by assignment"><option value="ALL">All assignments</option><option value="assigned">Assigned</option><option value="unassigned">Unassigned</option>{agents.map((agent) => <option value={agent.id} key={agent.id}>{agent.name}</option>)}</select>}<select value={filters.sort} onChange={(event) => updateFilter('sort', event.target.value)} aria-label="Sort tickets"><option value="newest">Newest</option><option value="oldest">Oldest</option><option value="priority">Highest priority</option><option value="sla">SLA deadline</option></select></div>{loading ? <div className="loading-state">Loading tickets…</div> : tickets.length ? <div className="ticket-table">{tickets.map((ticket) => <TicketCard ticket={ticket} key={ticket.id} />)}</div> : <div className="empty-state"><span className="empty-icon">⌁</span><h3>{meta.total ? 'No matching tickets' : 'No tickets yet'}</h3><p>{meta.total ? 'Try changing your filters or search terms.' : 'Report an incident and your support team will take it from there.'}</p>{!meta.total && <Link className="button button-secondary" to="/tickets/new">Report an incident</Link>}</div>}<div className="pagination" aria-label="Ticket pages"><button className="button button-ghost" type="button" disabled={page <= 1 || loading} onClick={() => setPage((current) => current - 1)}>← Previous</button><div>{pageNumbers.map((number) => <button className={`page-button ${number === page ? 'active' : ''}`} type="button" key={number} onClick={() => setPage(number)}>{number}</button>)}</div><span>Page {page} of {meta.totalPages}</span><button className="button button-ghost" type="button" disabled={page >= meta.totalPages || loading} onClick={() => setPage((current) => current + 1)}>Next →</button></div></section></main></>
}

export default Tickets
