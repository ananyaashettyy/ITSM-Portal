import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { addTicketComment, assignTicket, getTicket, getTicketHistory, getUsers, updateTicketPriority, updateTicketStatus } from '../services/api'
import { formatPriority, formatSlaRemaining, formatStatus } from '../services/formatters'

const WORKFLOW = { OPEN: ['TRIAGED'], TRIAGED: ['ASSIGNED'], ASSIGNED: ['IN_PROGRESS'], IN_PROGRESS: ['NEEDS_INFORMATION', 'RESOLVED'], NEEDS_INFORMATION: ['IN_PROGRESS'], RESOLVED: ['CLOSED'], CLOSED: [] }
const STATUS_PERMISSIONS = { TRIAGED: ['AGENT', 'ADMIN'], ASSIGNED: ['ADMIN'], IN_PROGRESS: ['AGENT', 'ADMIN'], NEEDS_INFORMATION: ['AGENT', 'ADMIN'], RESOLVED: ['AGENT', 'ADMIN'], CLOSED: ['ADMIN'] }
const priorities = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
const dateFormat = (value) => value ? new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '—'

function TicketDetails() {
  const { id } = useParams()
  const user = JSON.parse(localStorage.getItem('user') || 'null')
  const [ticket, setTicket] = useState(null)
  const [history, setHistory] = useState([])
  const [agents, setAgents] = useState([])
  const [workflowComment, setWorkflowComment] = useState('')
  const [newComment, setNewComment] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState('')

  const load = useCallback(async () => {
    try {
      const [ticketData, historyData] = await Promise.all([getTicket(id), getTicketHistory(id)])
      setTicket(ticketData)
      setHistory(historyData)
    } catch (requestError) { setError(requestError.message) } finally { setLoading(false) }
  }, [id])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    if (user?.role === 'ADMIN') getUsers().then((users) => setAgents(users.filter((person) => person.role === 'AGENT'))).catch((requestError) => setError(requestError.message))
  }, [user?.role])

  const update = async (kind, value) => {
    if (kind === 'status' && value === 'CLOSED' && !window.confirm('Close this ticket? This action completes the incident workflow.')) return
    setSaving(kind); setError('')
    try {
      if (kind === 'status') await updateTicketStatus(id, value, workflowComment)
      if (kind === 'priority') await updateTicketPriority(id, value)
      if (kind === 'assignee') await assignTicket(id, value)
      if (kind === 'status') setWorkflowComment('')
      await load()
    } catch (requestError) { setError(requestError.message) } finally { setSaving('') }
  }

  const submitComment = async (event) => {
    event.preventDefault()
    setSaving('comment'); setError('')
    try { await addTicketComment(id, newComment); setNewComment(''); await load() } catch (requestError) { setError(requestError.message) } finally { setSaving('') }
  }

  if (loading) return <><Navbar /><main className="app-shell"><div className="loading-state">Loading incident…</div></main></>
  if (!ticket) return <><Navbar /><main className="app-shell"><div className="alert alert-error">{error || 'Incident not found'}</div><Link className="back-link" to="/tickets">← Back to tickets</Link></main></>

  const isOperator = ['AGENT', 'ADMIN'].includes(user?.role)
  const nextStatuses = (WORKFLOW[ticket.status] || []).filter((status) => STATUS_PERMISSIONS[status]?.includes(user?.role))
  return <><Navbar /><main className="app-shell"><Link className="back-link" to="/tickets">← Back to tickets</Link><section className="detail-layout"><div className="detail-main"><div className="detail-heading"><div><span className="ticket-number">INC-{String(ticket.id).padStart(6, '0')}</span><h1>{ticket.title}</h1><p className="muted">Reported {dateFormat(ticket.created_at)} · {ticket.category}</p></div><span className={`status status-${ticket.status.toLowerCase()}`}><i />{formatStatus(ticket.status)}</span></div>{error && <div className="alert alert-error">{error}</div>}<div className="description-card"><h2>Incident description</h2><p>{ticket.description}</p></div><div className="detail-section"><div className="section-heading"><div><h2>Add information</h2><p className="muted">Keep the requester and support team informed.</p></div></div><form className="comment-form" onSubmit={submitComment}><textarea value={newComment} onChange={(event) => setNewComment(event.target.value)} maxLength="2000" rows="3" placeholder="Add a comment or useful detail…" required /><button className="button button-secondary" disabled={saving === 'comment'}>{saving === 'comment' ? 'Adding…' : 'Add comment'}</button></form></div><div className="detail-section"><div className="section-heading"><div><h2>Ticket history</h2><p className="muted">Every workflow action is recorded</p></div></div>{history.length ? <div className="timeline">{history.map((entry) => <div className="timeline-item" key={entry.id}><span className="timeline-dot" /><div><strong>{(entry.event_type || 'STATUS_CHANGE').replaceAll('_', ' ')}</strong>{entry.event_type !== 'COMMENT' && (entry.old_status || entry.new_status) && <p>{entry.old_status || 'Created'} → {entry.new_status || ''}</p>}<p>{entry.comment || 'Workflow action recorded'}</p><small>{entry.changed_by_name || 'Support team'} · {dateFormat(entry.changed_at)}</small></div></div>)}</div> : <p className="muted">No activity recorded yet.</p>}</div></div><aside className="detail-sidebar"><div className="side-card"><h3>Incident details</h3><dl><div><dt>Priority</dt><dd><span className={`priority priority-${ticket.priority.toLowerCase()}`}>{formatPriority(ticket.priority)}</span></dd></div><div><dt>SLA status</dt><dd className={`sla-detail-${(ticket.sla_status || 'NO_SLA').toLowerCase()}`}>{ticket.sla_status || 'Not set'}</dd></div><div><dt>Time remaining</dt><dd className={ticket.sla_remaining?.breached ? 'danger-text' : ''}>{formatSlaRemaining(ticket.sla_status, ticket.sla_remaining)}</dd></div><div><dt>SLA deadline</dt><dd className={ticket.sla_status === 'BREACHED' ? 'danger-text' : ''}>{dateFormat(ticket.sla_deadline)}</dd></div><div><dt>Assigned to</dt><dd>{ticket.agent_name || (ticket.assigned_to ? `Agent #${ticket.assigned_to}` : 'Unassigned')}</dd></div><div><dt>Requester</dt><dd>{ticket.requester_name || `User #${ticket.requester_id}`}</dd></div><div><dt>Last updated</dt><dd>{dateFormat(ticket.updated_at)}</dd></div></dl></div>{isOperator && <div className="side-card"><h3>Workflow controls</h3><label>Workflow comment<textarea className="workflow-comment" rows="4" value={workflowComment} onChange={(event) => setWorkflowComment(event.target.value)} placeholder="Add resolution or workflow context…" /></label>{nextStatuses.length ? <label>Move to<select disabled={saving === 'status'} value="" onChange={(event) => event.target.value && update('status', event.target.value)}><option value="">Select next status</option>{nextStatuses.map((value) => <option value={value} key={value}>{formatStatus(value)}</option>)}</select></label> : <p className="muted workflow-complete">This ticket has reached the end of its workflow.</p>}<label>Priority<select disabled={saving === 'priority'} value={ticket.priority} onChange={(event) => update('priority', event.target.value)}>{priorities.map((value) => <option value={value} key={value}>{formatPriority(value)}</option>)}</select></label>{user?.role === 'ADMIN' && <label>Assign agent<select disabled={saving === 'assignee'} value={ticket.assigned_to || ''} onChange={(event) => event.target.value && update('assignee', event.target.value)}><option value="">Select an agent</option>{agents.map((agent) => <option value={agent.id} key={agent.id}>{agent.name}</option>)}</select></label>}</div>}</aside></section></main></>
}

export default TicketDetails
