const db = require('../config/db')

const { calculateSlaDeadline } = require('../utils/sla')

const createTicket = async ({ title, description, category, priority = 'MEDIUM', requester_id, sla_deadline = calculateSlaDeadline(priority) }) => {
  const [result] = await db.query(
    `INSERT INTO tickets
      (title, description, category, priority, status, requester_id, sla_deadline)
     VALUES (?, ?, ?, ?, 'OPEN', ?, ?)`,
    [title, description, category, priority, requester_id, sla_deadline],
  )
  return result.insertId
}

const getAllTickets = async () => {
  const [rows] = await db.query('SELECT * FROM tickets ORDER BY created_at DESC')
  return rows
}

const getTicketsForUser = async (user, filters = {}) => {
  const conditions = []
  const params = []

  if (user.role === 'USER') {
    conditions.push('t.requester_id = ?')
    params.push(user.id)
  } else if (user.role === 'AGENT') {
    conditions.push('t.assigned_to = ?')
    params.push(user.id)
  }

  if (filters.search) {
    const term = `%${filters.search}%`
    conditions.push('(t.title LIKE ? OR t.description LIKE ? OR t.category LIKE ? OR CAST(t.id AS CHAR) LIKE ? OR requester.name LIKE ? OR agent.name LIKE ?)')
    params.push(term, term, term, term, term, term)
  }
  if (filters.status) { conditions.push('t.status = ?'); params.push(filters.status) }
  if (filters.priority) { conditions.push('t.priority = ?'); params.push(filters.priority) }
  if (filters.category) { conditions.push('t.category = ?'); params.push(filters.category) }
  if (filters.assignment === 'unassigned') conditions.push('t.assigned_to IS NULL')
  if (filters.assignment === 'assigned') conditions.push('t.assigned_to IS NOT NULL')
  if (filters.assignmentId) { conditions.push('t.assigned_to = ?'); params.push(filters.assignmentId) }

  const where = conditions.length ? ` WHERE ${conditions.join(' AND ')}` : ''
  const orderBy = {
    newest: 't.created_at DESC, t.id DESC',
    oldest: 't.created_at ASC, t.id ASC',
    priority: "FIELD(t.priority, 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'), t.created_at DESC",
    sla: 't.sla_deadline IS NULL, t.sla_deadline ASC, t.created_at DESC',
  }[filters.sort] || 't.created_at DESC, t.id DESC'
  const limit = filters.limit
  const offset = filters.offset
  const selectFrom = `
    FROM tickets t
    LEFT JOIN users requester ON t.requester_id = requester.id
    LEFT JOIN users agent ON t.assigned_to = agent.id${where}`

  const [[countRows], [summaryRows], [rows]] = await Promise.all([
    db.query(`SELECT COUNT(*) AS total ${selectFrom}`, params),
    db.query(`SELECT COUNT(*) AS total,
      COALESCE(SUM(t.status NOT IN ('RESOLVED', 'CLOSED')), 0) AS open,
      COALESCE(SUM(t.status IN ('IN_PROGRESS', 'NEEDS_INFORMATION')), 0) AS in_progress,
      COALESCE(SUM(t.status IN ('RESOLVED', 'CLOSED')), 0) AS resolved,
      COALESCE(SUM(t.sla_deadline IS NOT NULL AND t.sla_deadline < NOW() AND t.status NOT IN ('RESOLVED', 'CLOSED')), 0) AS breached
      ${selectFrom}`, params),
    db.query(`SELECT t.*, requester.name AS requester_name, requester.email AS requester_email,
      agent.name AS agent_name
      ${selectFrom} ORDER BY ${orderBy} LIMIT ${limit} OFFSET ${offset}`, params),
  ])
  return {
    rows,
    total: Number(countRows[0]?.total || 0),
    summary: {
      total: Number(summaryRows[0]?.total || 0),
      open: Number(summaryRows[0]?.open || 0),
      in_progress: Number(summaryRows[0]?.in_progress || 0),
      resolved: Number(summaryRows[0]?.resolved || 0),
      breached: Number(summaryRows[0]?.breached || 0),
    },
  }
}

const getTicketById = async (id) => {
  const [rows] = await db.query('SELECT * FROM tickets WHERE id = ?', [id])
  return rows[0]
}

const getTicketForUser = async (ticketId, user) => {
  let query = `
    SELECT t.*, requester.name AS requester_name, requester.email AS requester_email,
      agent.name AS agent_name
    FROM tickets t
    LEFT JOIN users requester ON t.requester_id = requester.id
    LEFT JOIN users agent ON t.assigned_to = agent.id
    WHERE t.id = ?`
  const params = [ticketId]
  if (user.role === 'USER') {
    query += ' AND t.requester_id = ?'
    params.push(user.id)
  } else if (user.role === 'AGENT') {
    query += ' AND t.assigned_to = ?'
    params.push(user.id)
  }
  const [rows] = await db.query(query, params)
  return rows[0]
}

const updateTicketStatus = async (id, status) => {
  const [result] = await db.query(
    'UPDATE tickets SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [status, id],
  )
  return result.affectedRows
}

const updateTicketPriority = async (id, priority, slaDeadline) => {
  const [result] = await db.query(
    'UPDATE tickets SET priority = ?, sla_deadline = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [priority, slaDeadline, id],
  )
  return result.affectedRows
}

const assignTicket = async (id, assignedTo) => {
  const [result] = await db.query(
    `UPDATE tickets SET assigned_to = ?, status = 'ASSIGNED', updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [assignedTo, id],
  )
  return result.affectedRows
}

module.exports = {
  createTicket,
  getAllTickets,
  getTicketsForUser,
  getTicketForUser,
  getTicketById,
  updateTicketStatus,
  updateTicketPriority,
  assignTicket,
}
