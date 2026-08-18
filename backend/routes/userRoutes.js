const express = require('express')
const controller = require('../controllers/userController')
const { authenticate, authorize } = require('../middleware/authMiddleware')

const router = express.Router()
router.get('/', authenticate, authorize('ADMIN'), controller.getUsers)
router.get('/:id', authenticate, authorize('ADMIN'), controller.getUser)
router.patch('/:id/role', authenticate, authorize('ADMIN'), controller.updateRole)
router.patch('/:id/status', authenticate, authorize('ADMIN'), controller.updateStatus)

module.exports = router
