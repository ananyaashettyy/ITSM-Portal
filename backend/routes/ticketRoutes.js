const express = require('express')
const controller = require('../controllers/ticketController')
const { authenticate, authorize } = require('../middleware/authMiddleware')

const router = express.Router()
router.post('/', authenticate, authorize('USER', 'AGENT', 'ADMIN'), controller.createTicket)
router.get('/', authenticate, authorize('USER', 'AGENT', 'ADMIN'), controller.getTicketsForUser)
router.get('/:id/history', authenticate, authorize('USER', 'AGENT', 'ADMIN'), controller.getTicketHistory)
router.post('/:id/comments', authenticate, authorize('USER', 'AGENT', 'ADMIN'), controller.addTicketComment)
router.get('/:id', authenticate, controller.getTicketById)
router.put('/:id/status', authenticate, authorize('AGENT', 'ADMIN'), controller.updateTicketStatus)
router.put('/:id/priority', authenticate, authorize('AGENT', 'ADMIN'), controller.updateTicketPriority)
router.put('/:id/assign', authenticate, authorize('ADMIN'), controller.assignTicket)

module.exports = router
