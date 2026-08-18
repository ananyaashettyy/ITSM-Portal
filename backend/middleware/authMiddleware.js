const jwt = require('jsonwebtoken')
const db = require('../config/db')

const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authentication required' })
  }
  try {
    const tokenUser = jwt.verify(authHeader.slice('Bearer '.length), process.env.JWT_SECRET)
    const [users] = await db.query('SELECT id, role, is_active FROM users WHERE id = ?', [tokenUser.id])
    if (!users.length) return res.status(401).json({ message: 'User account not found' })
    if (!users[0].is_active) return res.status(403).json({ message: 'Your account has been deactivated' })
    req.user = { id: users[0].id, role: users[0].role }
    next()
  } catch (error) {
    if (error.code) return next(error)
    res.status(401).json({ message: 'Invalid or expired token' })
  }
}

const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) return res.status(403).json({ message: 'Access denied' })
  next()
}

module.exports = { authenticate, authorize }
