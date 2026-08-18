const express = require('express')
const { register, login, getProfile } = require('../controllers/authController')
const { authenticate } = require('../middleware/authMiddleware')

const router = express.Router()
router.post('/register', register)
router.post('/login', login)
router.get('/me', authenticate, getProfile)

module.exports = router
