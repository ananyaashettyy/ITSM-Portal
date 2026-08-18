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

const getTicketsForUser = async (user) => {
  let query = `
    SELECT t.*, requester.name AS requester_name, requester.email AS requester_email,
      agent.name AS agent_name
    FROM tickets t
    LEFT JOIN users requester ON t.requester_id = requester.id
    LEFT JOIN users agent ON t.assigned_to = agent.id`
  const params = []

  if (user.role === 'USER') {
    query += ' WHERE t.requester_id = ?'
    params.push(user.id)
  } else if (user.role === 'AGENT') {
    query += ' WHERE t.assigned_to = ?'
    params.push(user.id)
  }
  query += ' ORDER BY t.created_at DESC'
  const [rows] = await db.query(query, params)
  return rows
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
