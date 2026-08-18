const errorMiddleware = (error, _req, res, _next) => {
  console.error(error)
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Request body must contain valid JSON' })
  }
  if (['ER_ACCESS_DENIED_ERROR', 'ER_BAD_DB_ERROR', 'ECONNREFUSED'].includes(error.code)) {
    return res.status(503).json({ message: 'Database unavailable. Check MySQL and backend/.env credentials.' })
  }
  if (error.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({ message: 'Referenced user does not exist' })
  }
  if (error.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ message: 'A record with that value already exists' })
  }
  if (error.code === 'ER_DATA_TOO_LONG' || error.code === 'ER_WARN_DATA_OUT_OF_RANGE') {
    return res.status(400).json({ message: 'One or more values are too long or invalid' })
  }
  return res.status(error.statusCode || 500).json({
    message: error.statusCode ? error.message : 'Internal server error',
  })
}

module.exports = errorMiddleware
