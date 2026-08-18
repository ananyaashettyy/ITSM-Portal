const db = require('../config/db')

const parseDays = (value) => {
  const days = String(value || 'all').toLowerCase()
  if (days === 'all') return null
  if (/^\d+$/.test(days) && [1, 7, 30].includes(Number(days))) return Number(days)
  return null
}

const getOverview = async (req, res, next) => {
  try {
    const days = parseDays(req.query.days)
    const ticketDateFilter = days ? ` AND t.created_at >= DATE_SUB(NOW(), INTERVAL ${days} DAY)` : ''
    const plainDateFilter = days ? ` WHERE created_at >= DATE_SUB(NOW(), INTERVAL ${days} DAY)` : ''
    const joinedDateFilter = days ? ` AND t.created_at >= DATE_SUB(NOW(), INTERVAL ${days} DAY)` : ''

    const [[total], [status], [priority], [sla], [agents], [resolution], [slaCompliance]] = await Promise.all([
      db.query(`SELECT COUNT(*) AS total FROM tickets t${plainDateFilter}`),
      db.query(`SELECT status, COUNT(*) AS count FROM tickets t${plainDateFilter} GROUP BY status ORDER BY count DESC`),
      db.query(`SELECT priority, COUNT(*) AS count FROM tickets t${plainDateFilter} GROUP BY priority ORDER BY count DESC`),
      db.query(`
        SELECT
          COALESCE(SUM(CASE WHEN sla_deadline IS NOT NULL AND sla_deadline < NOW() AND status NOT IN ('RESOLVED', 'CLOSED') THEN 1 ELSE 0 END), 0) AS breached,
          COALESCE(SUM(CASE WHEN sla_deadline IS NOT NULL AND sla_deadline >= NOW() AND sla_deadline <= DATE_ADD(NOW(), INTERVAL 1 HOUR) AND status NOT IN ('RESOLVED', 'CLOSED') THEN 1 ELSE 0 END), 0) AS at_risk
        FROM tickets${days ? ` WHERE created_at >= DATE_SUB(NOW(), INTERVAL ${days} DAY)` : ''}`),
      db.query(`
        SELECT u.id, u.name, COUNT(t.id) AS assigned_tickets
        FROM users u
        LEFT JOIN tickets t ON t.assigned_to = u.id${joinedDateFilter}
        WHERE u.role = 'AGENT'
        GROUP BY u.id, u.name
        ORDER BY assigned_tickets DESC, u.name ASC`),
      db.query(`
        SELECT COALESCE(ROUND(AVG(TIMESTAMPDIFF(MINUTE, created_at, updated_at)) / 60, 2), 0) AS avg_resolution_hours
        FROM tickets
        WHERE status IN ('RESOLVED', 'CLOSED')
          AND updated_at >= created_at${days ? ` AND created_at >= DATE_SUB(NOW(), INTERVAL ${days} DAY)` : ''}`),
      db.query(`
        SELECT COALESCE(ROUND((SUM(CASE WHEN updated_at <= sla_deadline THEN 1 ELSE 0 END) / NULLIF(COUNT(*), 0)) * 100, 2), 0) AS compliance
        FROM tickets
        WHERE status IN ('RESOLVED', 'CLOSED')
          AND sla_deadline IS NOT NULL${days ? ` AND created_at >= DATE_SUB(NOW(), INTERVAL ${days} DAY)` : ''}`),
    ])

    res.json({
      days: days || 'all',
      totalTickets: Number(total[0]?.total || 0),
      avgResolutionHours: Number(resolution[0]?.avg_resolution_hours || 0),
      slaCompliance: Number(slaCompliance[0]?.compliance || 0),
      statusDistribution: status.map((row) => ({ status: row.status, count: Number(row.count) })),
      priorityDistribution: priority.map((row) => ({ priority: row.priority, count: Number(row.count) })),
      sla: { breached: Number(sla[0]?.breached || 0), at_risk: Number(sla[0]?.at_risk || 0) },
      agentWorkload: agents.map((row) => ({ id: row.id, name: row.name, assigned_tickets: Number(row.assigned_tickets) })),
    })
  } catch (error) { next(error) }
}

module.exports = { getOverview }
