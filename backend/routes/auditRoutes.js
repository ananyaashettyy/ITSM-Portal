const express = require('express')
const auditModel = require('../models/auditModel')
const { authenticate, authorize } = require('../middleware/authMiddleware')

const router = express.Router()

router.get('/', authenticate, authorize('ADMIN'), async (_req, res, next) => {
  try { res.json(await auditModel.getAuditLogs()) } catch (error) { next(error) }
})

module.exports = router
