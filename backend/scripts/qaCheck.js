require('dotenv').config()
const db = require('../config/db')

const expectedTables = ['users', 'tickets', 'ticket_history', 'notifications', 'knowledge_articles', 'knowledge_feedback', 'audit_logs']

async function runQaCheck() {
  const missingEnvironment = ['DB_HOST', 'DB_NAME', 'DB_USER'].filter((name) => !process.env[name])
  if (missingEnvironment.length) throw new Error(`Missing backend environment values: ${missingEnvironment.join(', ')}`)
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET must be configured with at least 32 characters')

  await db.query('SELECT 1 AS ok')
  const [tables] = await db.query('SHOW TABLES')
  const tableNames = new Set(tables.map((row) => Object.values(row)[0]))
  const missingTables = expectedTables.filter((table) => !tableNames.has(table))
  if (missingTables.length) throw new Error(`Missing database tables: ${missingTables.join(', ')}`)

  const [userColumns] = await db.query('SHOW COLUMNS FROM users')
  const columns = new Set(userColumns.map((column) => column.Field))
  for (const required of ['role', 'is_active', 'updated_at']) {
    if (!columns.has(required)) throw new Error(`Missing users.${required} column; run node db/migrate.js`)
  }
  console.log(`QA check passed: database connected and ${expectedTables.length} ITSM tables are available.`)
}

runQaCheck().catch((error) => { console.error(`QA check failed: ${error.message}`); process.exitCode = 1 }).finally(() => db.end())
