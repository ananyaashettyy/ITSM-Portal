require('dotenv').config()
const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const authRoutes = require('./routes/authRoutes')
const dashboardRoutes = require('./routes/dashboardRoutes')
const ticketRoutes = require('./routes/ticketRoutes')
const userRoutes = require('./routes/userRoutes')
const notificationRoutes = require('./routes/notificationRoutes')
const knowledgeRoutes = require('./routes/knowledgeRoutes')
const analyticsRoutes = require('./routes/analyticsRoutes')
const auditRoutes = require('./routes/auditRoutes')
const reportRoutes = require('./routes/reportRoutes')
const cron = require('node-cron')
const db = require('./config/db')
const { runSlaMonitor } = require('./services/slaMonitor')
const errorMiddleware = require('./middleware/errorMiddleware')
const app = express()
const port = process.env.PORT || 5000
const frontendOrigin = process.env.CLIENT_URL || process.env.FRONTEND_URL || 'http://localhost:5173'
app.disable('x-powered-by')
app.use(helmet())
app.use(cors({ origin: frontendOrigin }))
app.use(express.json({ limit: '1mb' }))
app.get('/api/health', async (_req, res, next) => {
  try {
    await db.query('SELECT 1 AS ok')
    res.json({ status: 'ok', database: 'connected', message: 'ITSM API is running' })
  } catch (error) { next(error) }
})
app.use('/api/auth', authRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/tickets', ticketRoutes)
app.use('/api/users', userRoutes)
app.use('/api/notifications', notificationRoutes)
app.use('/api/knowledge', knowledgeRoutes)
app.use('/api/analytics', analyticsRoutes)
app.use('/api/audit', auditRoutes)
app.use('/api/reports', reportRoutes)
app.use((_req, res) => res.status(404).json({ message: 'API route not found' }))
app.use(errorMiddleware)

cron.schedule('*/5 * * * *', async () => {
  try {
    console.log('Running SLA monitor...')
    const result = await runSlaMonitor()
    if (result.alertsCreated > 0) console.log(`SLA monitor created ${result.alertsCreated} notification(s)`)
  } catch (error) {
    console.error('SLA monitor error:', error.message)
  }
})

app.listen(port, () => console.log(`ITSM API listening on port ${port}`))
