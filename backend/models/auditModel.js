const db = require('../config/db')

const createAuditLog = async ({ userId, action, entityType = null, entityId = null, description = null }) => {
  const [result] = await db.query(
    `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, description)
     VALUES (?, ?, ?, ?, ?)`,
    [userId, action, entityType, entityId, description],
  )
  return result.insertId
}

const getAuditLogs = async () => {
  const [rows] = await db.query(
    `SELECT a.*, u.name AS user_name, u.email AS user_email
     FROM audit_logs a
     JOIN users u ON u.id = a.user_id
     ORDER BY a.created_at DESC, a.id DESC
     LIMIT 200`,
  )
  return rows
}

module.exports = { createAuditLog, getAuditLogs }
