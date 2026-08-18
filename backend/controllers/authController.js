const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const db = require('../config/db')
const userModel = require('../models/userModel')

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const register = async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim()
    const email = String(req.body.email || '').trim().toLowerCase()
    const password = String(req.body.password || '')
    if (!name || name.length > 100) return res.status(400).json({ message: 'Name is required and must be 100 characters or fewer' })
    if (!emailPattern.test(email) || email.length > 150) return res.status(400).json({ message: 'A valid email address is required' })
    if (password.length < 8 || password.length > 72) return res.status(400).json({ message: 'Password must be between 8 and 72 characters' })

    const [existingUsers] = await db.query('SELECT id FROM users WHERE email = ?', [email])
    if (existingUsers.length > 0) return res.status(409).json({ message: 'User with this email already exists' })

    const hashedPassword = await bcrypt.hash(password, 10)
    const [result] = await db.query(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      [name, email, hashedPassword, 'USER'],
    )
    res.status(201).json({ message: 'User registered successfully', userId: result.insertId })
  } catch (error) { next(error) }
}

const login = async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase()
    const password = String(req.body.password || '')
    if (!emailPattern.test(email) || !password) return res.status(400).json({ message: 'A valid email and password are required' })

    const [users] = await db.query('SELECT id, name, email, password, role, is_active FROM users WHERE email = ?', [email])
    if (users.length === 0 || !await bcrypt.compare(password, users[0].password)) {
      return res.status(401).json({ message: 'Invalid email or password' })
    }
    if (!users[0].is_active) return res.status(403).json({ message: 'Your account has been deactivated' })
    if (!process.env.JWT_SECRET) {
      const error = new Error('JWT_SECRET is not configured')
      error.statusCode = 500
      throw error
    }

    const user = users[0]
    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '1d' },
    )
    res.json({
      message: 'Login successful',
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    })
  } catch (error) { next(error) }
}

const getProfile = async (req, res, next) => {
  try {
    const user = await userModel.getUserById(req.user.id)
    if (!user) return res.status(404).json({ message: 'User not found' })
    res.json(user)
  } catch (error) { next(error) }
}

module.exports = { register, login, getProfile }
