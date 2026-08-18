const fs = require('fs')
const path = require('path')
const db = require('../config/db')

async function migrate() {
  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8')
  for (const statement of schema.split(';').map((part) => part.trim()).filter(Boolean)) await db.query(statement)
  const [columns] = await db.query('SHOW COLUMNS FROM users')
  const names = new Set(columns.map((column) => column.Field))
  if (!names.has('is_active')) await db.query('ALTER TABLE users ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT TRUE')
  if (!names.has('updated_at')) await db.query('ALTER TABLE users ADD COLUMN updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP')
  console.log('ITSM schema is up to date')
}

migrate().catch((error) => { console.error(`Migration failed: ${error.message}`); process.exitCode = 1 }).finally(() => db.end())
