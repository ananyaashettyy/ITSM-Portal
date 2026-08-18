const db = require('../config/db')

const getAllUsers = async () => {
  const [rows] = await db.query(
    'SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC',
  )
  return rows
}

const getUserById = async (id) => {
  const [rows] = await db.query(
    'SELECT id, name, email, role, created_at FROM users WHERE id = ?',
    [id],
  )
  return rows[0]
}

module.exports = { getAllUsers, getUserById }
