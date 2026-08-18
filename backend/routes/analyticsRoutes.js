const express = require('express')
const { getOverview } = require('../controllers/analyticsController')
const { authenticate, authorize } = require('../middleware/authMiddleware')

const router = express.Router()
router.get('/overview', authenticate, authorize('ADMIN', 'AGENT'), getOverview)

module.exports = router
