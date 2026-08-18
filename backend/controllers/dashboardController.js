const db = require('../config/db')

const getAdminDashboard = async (_req, res, next) => {
  try {
    const [rows] = await db.query(`
      SELECT
        COUNT(*) AS total_tickets,
        COALESCE(SUM(status = 'OPEN'), 0) AS open_tickets,
        COALESCE(SUM(status = 'IN_PROGRESS'), 0) AS in_progress_tickets,
        COALESCE(SUM(status = 'RESOLVED'), 0) AS resolved_tickets,
        COALESCE(SUM(status = 'CLOSED'), 0) AS closed_tickets,
        COALESCE(SUM(priority = 'CRITICAL'), 0) AS critical_tickets,
        COALESCE(SUM(sla_deadline IS NOT NULL AND sla_deadline >= NOW() AND sla_deadline <= DATE_ADD(NOW(), INTERVAL 1 HOUR) AND status NOT IN ('RESOLVED', 'CLOSED')), 0) AS at_risk_tickets,
        COALESCE(SUM(sla_deadline IS NOT NULL AND sla_deadline < NOW() AND status NOT IN ('RESOLVED', 'CLOSED')), 0) AS breached_tickets
      FROM tickets
    `)
    res.json(rows[0])
  } catch (error) { next(error) }
}

const getDashboardStats = async (req, res, next) => {
  try {
    let query = `
      SELECT
        COUNT(*) AS total_tickets,
        COALESCE(SUM(status = 'OPEN'), 0) AS open_tickets,
        COALESCE(SUM(status = 'TRIAGED'), 0) AS triaged_tickets,
        COALESCE(SUM(status = 'ASSIGNED'), 0) AS assigned_tickets,
        COALESCE(SUM(status = 'IN_PROGRESS'), 0) AS in_progress_tickets,
        COALESCE(SUM(status = 'RESOLVED'), 0) AS resolved_tickets,
        COALESCE(SUM(status = 'CLOSED'), 0) AS closed_tickets,
        COALESCE(SUM(priority = 'CRITICAL'), 0) AS critical_tickets,
        COALESCE(SUM(priority = 'HIGH'), 0) AS high_tickets,
        COALESCE(SUM(sla_deadline IS NOT NULL AND sla_deadline >= NOW() AND sla_deadline <= DATE_ADD(NOW(), INTERVAL 1 HOUR) AND status NOT IN ('RESOLVED', 'CLOSED')), 0) AS at_risk_tickets,
        COALESCE(SUM(sla_deadline IS NOT NULL AND sla_deadline < NOW() AND status NOT IN ('RESOLVED', 'CLOSED')), 0) AS breached_tickets
      FROM tickets`
    const params = []
    if (req.user.role === 'USER') {
      query += ' WHERE requester_id = ?'
      params.push(req.user.id)
    } else if (req.user.role === 'AGENT') {
      query += ' WHERE assigned_to = ?'
      params.push(req.user.id)
    }
    const [rows] = await db.query(query, params)
    res.json(rows[0])
  } catch (error) { next(error) }
}

module.exports = { getAdminDashboard, getDashboardStats }
