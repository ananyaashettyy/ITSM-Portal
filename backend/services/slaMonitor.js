const db = require('../config/db')
const notificationModel = require('../models/notificationModel')
const auditModel = require('../models/auditModel')

const ONE_HOUR_MS = 60 * 60 * 1000

const notifyOnce = async ({ userId, ticketId, type, title, message }) => {
  if (!userId) return false
  const exists = await notificationModel.notificationExists({ userId, ticketId, type })
  if (exists) return false
  await notificationModel.createNotification({ userId, ticketId, type, title, message })
  return true
}

const runSlaMonitor = async () => {
  const [tickets] = await db.query(
    `SELECT id, title, priority, status, sla_deadline, requester_id, assigned_to
     FROM tickets
     WHERE sla_deadline IS NOT NULL
       AND status NOT IN ('RESOLVED', 'CLOSED')`,
  )
  const [admins] = await db.query("SELECT id FROM users WHERE role = 'ADMIN'")
  const now = Date.now()
  let alertsCreated = 0

  for (const ticket of tickets) {
    const remaining = new Date(ticket.sla_deadline).getTime() - now
    if (remaining > 0 && remaining <= ONE_HOUR_MS && ticket.assigned_to) {
      const created = await notifyOnce({
        userId: ticket.assigned_to,
        ticketId: ticket.id,
        type: 'SLA_AT_RISK',
        title: 'SLA At Risk',
        message: `Ticket #${ticket.id} has less than 1 hour remaining on its SLA.`,
      })
      if (created) alertsCreated += 1
    }

    if (remaining <= 0) {
      if (ticket.assigned_to) {
        const created = await notifyOnce({
          userId: ticket.assigned_to,
          ticketId: ticket.id,
          type: 'SLA_BREACHED',
          title: 'SLA Breached',
          message: `Ticket #${ticket.id} has breached its SLA.`,
        })
        if (created) alertsCreated += 1
        if (created) await auditModel.createAuditLog({ userId: ticket.assigned_to, action: 'SLA_BREACHED', entityType: 'TICKET', entityId: ticket.id, description: `Ticket #${ticket.id} breached its SLA` })
      }

      for (const admin of admins) {
        const created = await notifyOnce({
          userId: admin.id,
          ticketId: ticket.id,
          type: 'ESCALATION',
          title: 'Ticket Escalation',
          message: `Ticket #${ticket.id} has breached its SLA and requires attention.`,
        })
        if (created) alertsCreated += 1
        if (created) await auditModel.createAuditLog({ userId: admin.id, action: 'SLA_ESCALATED', entityType: 'TICKET', entityId: ticket.id, description: `Ticket #${ticket.id} was escalated to Admin after an SLA breach` })
      }
    }
  }

  return { checked: tickets.length, alertsCreated }
}

module.exports = { runSlaMonitor }
