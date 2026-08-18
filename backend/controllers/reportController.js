const db = require('../config/db')

const STATUSES = new Set(['OPEN', 'TRIAGED', 'ASSIGNED', 'IN_PROGRESS', 'NEEDS_INFORMATION', 'RESOLVED', 'CLOSED'])
const PRIORITIES = new Set(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'])

const parseId = (value) => /^\d+$/.test(String(value || '')) ? Number(value) : null
const validDate = (value) => {
  if (!value) return true
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value))) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

const buildFilters = (req) => {
  const conditions = []
  const params = []
  const from = String(req.query.from || '').trim()
  const to = String(req.query.to || '').trim()
  const status = String(req.query.status || '').trim().toUpperCase()
  const priority = String(req.query.priority || '').trim().toUpperCase()
  const rawAgent = String(req.query.agent || '').trim()
  const requestedAgent = parseId(rawAgent)
  if (!validDate(from) || !validDate(to)) return { error: 'Dates must use YYYY-MM-DD format' }
  if (from && to && from > to) return { error: 'The start date must be before the end date' }
  if (status && !STATUSES.has(status)) return { error: 'Invalid status filter' }
  if (priority && !PRIORITIES.has(priority)) return { error: 'Invalid priority filter' }
  if (rawAgent && !requestedAgent) return { error: 'Invalid agent filter' }
  if (req.user.role === 'AGENT' && requestedAgent && requestedAgent !== Number(req.user.id)) return { error: 'Agents can only view their own report' }
  const agent = req.user.role === 'AGENT' ? Number(req.user.id) : requestedAgent
  if (from) { conditions.push('t.created_at >= ?'); params.push(`${from} 00:00:00`) }
  if (to) { conditions.push('t.created_at < DATE_ADD(?, INTERVAL 1 DAY)'); params.push(`${to} 00:00:00`) }
  if (status) { conditions.push('t.status = ?'); params.push(status) }
  if (priority) { conditions.push('t.priority = ?'); params.push(priority) }
  if (agent) { conditions.push('t.assigned_to = ?'); params.push(agent) }
  return { where: conditions.length ? ` WHERE ${conditions.join(' AND ')}` : '', params, values: { from, to, status, priority, agent: agent || '' } }
}

const getTicketReport = async (req, res, next) => {
  try {
    const filter = buildFilters(req)
    if (filter.error) return res.status(400).json({ message: filter.error })
    const { where, params, values } = filter
    const [[metricsRows], [statusRows], [priorityRows], [agentRows], [ticketRows]] = await Promise.all([
      db.query(`SELECT COUNT(*) AS total,
        COALESCE(SUM(t.status IN ('RESOLVED', 'CLOSED')), 0) AS resolved,
        COALESCE(SUM(t.status NOT IN ('RESOLVED', 'CLOSED')), 0) AS open,
        COALESCE(SUM(t.sla_deadline IS NOT NULL AND t.sla_deadline < NOW() AND t.status NOT IN ('RESOLVED', 'CLOSED')), 0) AS sla_breaches,
        COALESCE(ROUND((SUM(CASE WHEN t.status IN ('RESOLVED', 'CLOSED') AND t.sla_deadline IS NOT NULL AND t.updated_at <= t.sla_deadline THEN 1 ELSE 0 END) / NULLIF(SUM(t.status IN ('RESOLVED', 'CLOSED') AND t.sla_deadline IS NOT NULL), 0)) * 100, 2), 0) AS sla_compliance,
        COALESCE(ROUND(AVG(CASE WHEN t.status IN ('RESOLVED', 'CLOSED') THEN TIMESTAMPDIFF(MINUTE, t.created_at, t.updated_at) END) / 60, 2), 0) AS avg_resolution_hours
        FROM tickets t${where}`, params),
      db.query(`SELECT t.status, COUNT(*) AS count FROM tickets t${where} GROUP BY t.status ORDER BY count DESC`, params),
      db.query(`SELECT t.priority, COUNT(*) AS count FROM tickets t${where} GROUP BY t.priority ORDER BY FIELD(t.priority, 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW')`, params),
      db.query(`SELECT u.id, u.name, u.email,
        COUNT(t.id) AS assigned_tickets,
        COALESCE(SUM(t.status IN ('RESOLVED', 'CLOSED')), 0) AS resolved_tickets,
        COALESCE(ROUND(AVG(CASE WHEN t.status IN ('RESOLVED', 'CLOSED') THEN TIMESTAMPDIFF(MINUTE, t.created_at, t.updated_at) END) / 60, 2), 0) AS avg_resolution_hours,
        COALESCE(ROUND((SUM(CASE WHEN t.status IN ('RESOLVED', 'CLOSED') AND t.sla_deadline IS NOT NULL AND t.updated_at <= t.sla_deadline THEN 1 ELSE 0 END) / NULLIF(SUM(t.status IN ('RESOLVED', 'CLOSED') AND t.sla_deadline IS NOT NULL), 0)) * 100, 2), 0) AS sla_compliance
        FROM users u JOIN tickets t ON t.assigned_to = u.id${where ? `${where} AND` : ' WHERE'} u.role = 'AGENT'
        GROUP BY u.id, u.name, u.email ORDER BY resolved_tickets DESC, assigned_tickets DESC, u.name ASC`, params),
      db.query(`SELECT t.id, t.title, t.category, t.priority, t.status, t.requester_id, requester.name AS requester_name,
        t.assigned_to, agent.name AS agent_name, t.sla_deadline, t.created_at, t.updated_at
        FROM tickets t LEFT JOIN users requester ON t.requester_id = requester.id LEFT JOIN users agent ON t.assigned_to = agent.id${where}
        ORDER BY t.created_at DESC, t.id DESC LIMIT 5000`, params),
    ])
    const metrics = metricsRows[0] || {}
    res.json({
      filters: values,
      totalTickets: Number(metrics.total || 0),
      resolvedTickets: Number(metrics.resolved || 0),
      openTickets: Number(metrics.open || 0),
      slaBreaches: Number(metrics.sla_breaches || 0),
      slaCompliance: Number(metrics.sla_compliance || 0),
      averageResolutionHours: Number(metrics.avg_resolution_hours || 0),
      metrics: {
        total: Number(metrics.total || 0), resolved: Number(metrics.resolved || 0), open: Number(metrics.open || 0),
        sla_breaches: Number(metrics.sla_breaches || 0), sla_compliance: Number(metrics.sla_compliance || 0),
        avg_resolution_hours: Number(metrics.avg_resolution_hours || 0),
      },
      statusDistribution: statusRows.map((row) => ({ status: row.status, count: Number(row.count) })),
      priorityDistribution: priorityRows.map((row) => ({ priority: row.priority, count: Number(row.count) })),
      agentPerformance: agentRows.map((row) => ({ id: row.id, name: row.name, email: row.email, assigned_tickets: Number(row.assigned_tickets), resolved_tickets: Number(row.resolved_tickets), avg_resolution_hours: Number(row.avg_resolution_hours), sla_compliance: Number(row.sla_compliance) })),
      tickets: ticketRows,
    })
  } catch (error) { next(error) }
}

module.exports = { getTicketReport }
