const express = require('express')
const { getNotifications, getUnreadCount, markNotificationRead } = require('../controllers/notificationController')
const { authenticate } = require('../middleware/authMiddleware')

const router = express.Router()

router.get('/', authenticate, getNotifications)
router.get('/unread-count', authenticate, getUnreadCount)
router.put('/:id/read', authenticate, markNotificationRead)

module.exports = router
