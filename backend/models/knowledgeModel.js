const db = require('../config/db')

const articleSelect = `
  SELECT ka.*, u.name AS author_name,
    (ka.helpful_count + ka.not_helpful_count) AS feedback_count,
    CASE WHEN (ka.helpful_count + ka.not_helpful_count) = 0 THEN 0
      ELSE ROUND((ka.helpful_count / (ka.helpful_count + ka.not_helpful_count)) * 100, 2) END AS helpful_percent
  FROM knowledge_articles ka
  JOIN users u ON ka.created_by = u.id`

const getArticles = async ({ search = '', category = '', sort = 'recent' } = {}) => {
  const words = String(search).trim().split(/\s+/).filter(Boolean).slice(0, 8)
  const conditions = ['ka.is_published = TRUE']
  const params = []
  if (category) { conditions.push('ka.category = ?'); params.push(category) }
  if (words.length) {
    conditions.push(`(${words.map(() => '(ka.title LIKE ? OR ka.content LIKE ? OR ka.category LIKE ? OR ka.tags LIKE ?)').join(' OR ')})`)
    words.forEach((word) => { const term = `%${word}%`; params.push(term, term, term, term) })
  }
  const orderBy = {
    recent: 'ka.created_at DESC, ka.id DESC',
    popular: 'ka.view_count DESC, feedback_count DESC, ka.created_at DESC',
    helpful: 'helpful_percent DESC, feedback_count DESC, ka.view_count DESC',
  }[sort] || 'ka.created_at DESC, ka.id DESC'
  const [rows] = await db.query(`${articleSelect} WHERE ${conditions.join(' AND ')} ORDER BY ${orderBy}`, params)
  return rows
}

const getArticleById = async (id) => {
  const [rows] = await db.query(
    `${articleSelect}
     WHERE ka.id = ? AND ka.is_published = TRUE`,
    [id],
  )
  return rows[0]
}

const searchArticles = async (search, options = {}) => getArticles({ ...options, search })

const incrementViews = async (id) => {
  await db.query('UPDATE knowledge_articles SET view_count = view_count + 1 WHERE id = ?', [id])
}

const createArticle = async ({ title, category, content, tags, createdBy }) => {
  const [result] = await db.query(
    `INSERT INTO knowledge_articles (title, category, content, tags, created_by)
     VALUES (?, ?, ?, ?, ?)`,
    [title, category, content, tags || null, createdBy],
  )
  return result.insertId
}

const submitFeedback = async ({ articleId, userId, isHelpful }) => {
  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()
    const [articles] = await connection.query(
      'SELECT id FROM knowledge_articles WHERE id = ? AND is_published = TRUE',
      [articleId],
    )
    if (!articles.length) {
      await connection.rollback()
      return false
    }

    const [existing] = await connection.query(
      'SELECT is_helpful FROM knowledge_feedback WHERE article_id = ? AND user_id = ? FOR UPDATE',
      [articleId, userId],
    )

    if (!existing.length) {
      await connection.query(
        'INSERT INTO knowledge_feedback (article_id, user_id, is_helpful) VALUES (?, ?, ?)',
        [articleId, userId, isHelpful],
      )
      await connection.query(
        `UPDATE knowledge_articles
         SET ${isHelpful ? 'helpful_count' : 'not_helpful_count'} = ${isHelpful ? 'helpful_count' : 'not_helpful_count'} + 1
         WHERE id = ?`,
        [articleId],
      )
    } else if (Boolean(existing[0].is_helpful) !== isHelpful) {
      await connection.query(
        'UPDATE knowledge_feedback SET is_helpful = ? WHERE article_id = ? AND user_id = ?',
        [isHelpful, articleId, userId],
      )
      await connection.query(
        `UPDATE knowledge_articles
         SET helpful_count = helpful_count ${isHelpful ? '+' : '-'} 1,
             not_helpful_count = not_helpful_count ${isHelpful ? '-' : '+'} 1
         WHERE id = ?`,
        [articleId],
      )
    }

    await connection.commit()
    return true
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}

module.exports = { getArticles, getArticleById, searchArticles, incrementViews, createArticle, submitFeedback }
