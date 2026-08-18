const knowledgeModel = require('../models/knowledgeModel')

const parseId = (value) => /^\d+$/.test(String(value)) ? Number(value) : null

const getArticles = async (req, res, next) => {
  try {
    const search = String(req.query.search || '').trim()
    res.json(search ? await knowledgeModel.searchArticles(search) : await knowledgeModel.getArticles())
  } catch (error) { next(error) }
}

const getArticle = async (req, res, next) => {
  try {
    const id = parseId(req.params.id)
    if (!id) return res.status(400).json({ message: 'Invalid knowledge article id' })
    const article = await knowledgeModel.getArticleById(id)
    if (!article) return res.status(404).json({ message: 'Knowledge article not found' })
    await knowledgeModel.incrementViews(id)
    article.view_count += 1
    res.json(article)
  } catch (error) { next(error) }
}

const createArticle = async (req, res, next) => {
  try {
    const title = String(req.body.title || '').trim()
    const category = String(req.body.category || '').trim()
    const content = String(req.body.content || '').trim()
    const tags = String(req.body.tags || '').trim()
    if (!title || !category || !content) return res.status(400).json({ message: 'Title, category and content are required' })
    const id = await knowledgeModel.createArticle({ title, category, content, tags, createdBy: req.user.id })
    res.status(201).json({ message: 'Knowledge article created', id })
  } catch (error) { next(error) }
}

const submitFeedback = async (req, res, next) => {
  try {
    if (typeof req.body.isHelpful !== 'boolean') return res.status(400).json({ message: 'Feedback must be true or false' })
    const id = parseId(req.params.id)
    if (!id) return res.status(400).json({ message: 'Invalid knowledge article id' })
    const submitted = await knowledgeModel.submitFeedback({ articleId: id, userId: req.user.id, isHelpful: req.body.isHelpful })
    if (!submitted) return res.status(404).json({ message: 'Knowledge article not found' })
    res.json({ message: 'Feedback submitted' })
  } catch (error) { next(error) }
}

module.exports = { getArticles, getArticle, createArticle, submitFeedback }
