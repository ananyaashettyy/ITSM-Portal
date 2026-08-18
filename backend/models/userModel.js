const db = require('../config/db')

const userStatsSelect = `
  SELECT u.id, u.name, u.email, u.role, u.is_active, u.created_at, u.updated_at,
    COALESCE(created.ticket_count, 0) AS ticket_count,
    COALESCE(assigned.assigned_ticket_count, 0) AS assigned_ticket_count,
    COALESCE(assigned.resolved_ticket_count, 0) AS resolved_ticket_count
  FROM users u
  LEFT JOIN (
    SELECT requester_id, COUNT(*) AS ticket_count
    FROM tickets
    GROUP BY requester_id
  ) created ON created.requester_id = u.id
  LEFT JOIN (
    SELECT assigned_to,
      COUNT(*) AS assigned_ticket_count,
      SUM(status IN ('RESOLVED', 'CLOSED')) AS resolved_ticket_count
    FROM tickets
    WHERE assigned_to IS NOT NULL
    GROUP BY assigned_to
  ) assigned ON assigned.assigned_to = u.id`

const getAllUsers = async () => {
  const [rows] = await db.query(`${userStatsSelect} ORDER BY u.created_at DESC`)
  return rows
}

const getUserById = async (id) => {
  const [rows] = await db.query(`${userStatsSelect} WHERE u.id = ?`, [id])
  return rows[0]
}

const getRecentActivity = async (id) => {
  const [rows] = await db.query(
    `SELECT h.id, h.ticket_id, h.event_type, h.old_status, h.new_status, h.comment, h.changed_at,
      t.title AS ticket_title, u.name AS changed_by_name
     FROM ticket_history h
     JOIN tickets t ON t.id = h.ticket_id
     LEFT JOIN users u ON u.id = h.changed_by
     WHERE t.requester_id = ? OR t.assigned_to = ?
     ORDER BY h.changed_at DESC, h.id DESC
     LIMIT 20`,
    [id, id],
  )
  return rows
}

const updateRole = async (id, role) => {
  const [result] = await db.query('UPDATE users SET role = ? WHERE id = ?', [role, id])
  return result.affectedRows
}

const updateStatus = async (id, isActive) => {
  const [result] = await db.query('UPDATE users SET is_active = ? WHERE id = ?', [isActive, id])
  return result.affectedRows
}

const countActiveAdmins = async (excludeId = null) => {
  const [rows] = await db.query(
    `SELECT COUNT(*) AS count FROM users
     WHERE role = 'ADMIN' AND is_active = TRUE AND (? IS NULL OR id <> ?)`,
    [excludeId, excludeId],
  )
  return Number(rows[0].count)
}

module.exports = { getAllUsers, getUserById, getRecentActivity, updateRole, updateStatus, countActiveAdmins }
