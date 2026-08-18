const express = require('express')
const { getTicketReport } = require('../controllers/reportController')
const { authenticate, authorize } = require('../middleware/authMiddleware')

const router = express.Router()
router.get('/tickets', authenticate, authorize('ADMIN', 'AGENT'), getTicketReport)

module.exports = router
