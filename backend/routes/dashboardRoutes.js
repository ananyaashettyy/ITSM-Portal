const express = require('express')
const { getAdminDashboard, getDashboardStats } = require('../controllers/dashboardController')
const { authenticate, authorize } = require('../middleware/authMiddleware')

const router = express.Router()
router.get('/admin', authenticate, authorize('ADMIN'), getAdminDashboard)
router.get('/stats', authenticate, authorize('USER', 'AGENT', 'ADMIN'), getDashboardStats)

module.exports = router
