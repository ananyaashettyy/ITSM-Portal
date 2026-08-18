const db = require('../config/db')

const addHistory = async ({ ticketId, eventType = 'STATUS_CHANGE', oldStatus = null, newStatus = null, changedBy, comment = null }) => {
  const [result] = await db.query(
    `INSERT INTO ticket_history
      (ticket_id, event_type, old_status, new_status, changed_by, comment)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [ticketId, eventType, oldStatus, newStatus, changedBy, comment],
  )
  return result.insertId
}

const getTicketHistory = async (ticketId) => {
  const [rows] = await db.query(
    `SELECT h.*, u.name AS changed_by_name
     FROM ticket_history h
     LEFT JOIN users u ON h.changed_by = u.id
     WHERE h.ticket_id = ?
     ORDER BY h.changed_at ASC, h.id ASC`,
    [ticketId],
  )
  return rows
}

module.exports = { addHistory, getTicketHistory }
