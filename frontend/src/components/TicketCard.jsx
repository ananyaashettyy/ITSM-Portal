import { Link } from 'react-router-dom'
import { formatPriority, formatSlaRemaining, formatStatus, getSlaClass } from '../services/formatters'

function TicketCard({ ticket }) {
  return (
    <Link className="ticket-row" to={`/tickets/${ticket.id}`}>
      <div className="ticket-id">INC-{String(ticket.id).padStart(6, '0')}</div>
      <div className="ticket-main"><strong>{ticket.title}</strong><span>{ticket.category} · {new Date(ticket.created_at).toLocaleDateString()}</span></div>
      <span className={`priority priority-${ticket.priority.toLowerCase()}`}>{formatPriority(ticket.priority)}</span>
      <span className={`sla-pill ${getSlaClass(ticket.sla_status)}`} title={ticket.sla_deadline ? `Deadline: ${new Date(ticket.sla_deadline).toLocaleString()}` : undefined}><i />{formatSlaRemaining(ticket.sla_status, ticket.sla_remaining)}</span>
      <span className={`status status-${ticket.status.toLowerCase()}`}><i />{formatStatus(ticket.status)}</span>
      <span className="row-chevron">›</span>
    </Link>
  )
}

export default TicketCard
