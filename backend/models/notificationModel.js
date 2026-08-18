const db = require('../config/db')

const createNotification = async ({ userId, ticketId, type, title, message }) => {
  const [result] = await db.query(
    `INSERT INTO notifications (user_id, ticket_id, type, title, message)
     VALUES (?, ?, ?, ?, ?)`,
    [userId, ticketId || null, type, title, message],
  )
  return result.insertId
}

const getUserNotifications = async (userId) => {
  const [rows] = await db.query(
    `SELECT n.*, t.title AS ticket_title
     FROM notifications n
     LEFT JOIN tickets t ON n.ticket_id = t.id
     WHERE n.user_id = ?
     ORDER BY n.created_at DESC, n.id DESC`,
    [userId],
  )
  return rows
}

const getUnreadCount = async (userId) => {
  const [rows] = await db.query(
    `SELECT COUNT(*) AS count
     FROM notifications
     WHERE user_id = ? AND is_read = FALSE`,
    [userId],
  )
  return Number(rows[0].count)
}

const markAsRead = async (notificationId, userId) => {
  const [result] = await db.query(
    `UPDATE notifications
     SET is_read = TRUE
     WHERE id = ? AND user_id = ?`,
    [notificationId, userId],
  )
  return result.affectedRows
}

const notificationExists = async ({ userId, ticketId, type }) => {
  const [rows] = await db.query(
    `SELECT id
     FROM notifications
     WHERE user_id = ? AND ticket_id = ? AND type = ?
     LIMIT 1`,
    [userId, ticketId, type],
  )
  return rows.length > 0
}

module.exports = {
  createNotification,
  getUserNotifications,
  getUnreadCount,
  markAsRead,
  notificationExists,
}
