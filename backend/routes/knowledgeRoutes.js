const express = require('express')
const { getArticles, getArticle, createArticle, submitFeedback } = require('../controllers/knowledgeController')
const { authenticate, authorize } = require('../middleware/authMiddleware')

const router = express.Router()

router.get('/', authenticate, getArticles)
router.get('/:id', authenticate, getArticle)
router.post('/', authenticate, authorize('ADMIN', 'AGENT'), createArticle)
router.post('/:id/feedback', authenticate, submitFeedback)

module.exports = router
