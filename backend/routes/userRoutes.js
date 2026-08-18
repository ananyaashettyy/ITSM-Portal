const express = require('express')
const controller = require('../controllers/userController')
const { authenticate, authorize } = require('../middleware/authMiddleware')

const router = express.Router()
router.get('/', authenticate, authorize('ADMIN'), controller.getUsers)
router.get('/:id', authenticate, authorize('ADMIN'), controller.getUserById)

module.exports = router
