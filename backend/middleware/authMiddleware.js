const jwt = require('jsonwebtoken')

const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authentication required' })
  }
  try {
    req.user = jwt.verify(authHeader.slice('Bearer '.length), process.env.JWT_SECRET)
    next()
  } catch (_error) {
    res.status(401).json({ message: 'Invalid or expired token' })
  }
}

const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) return res.status(403).json({ message: 'Access denied' })
  next()
}

module.exports = { authenticate, authorize }
