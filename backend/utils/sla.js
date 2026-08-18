const SLA_HOURS = { CRITICAL: 4, HIGH: 8, MEDIUM: 24, LOW: 48 }

const calculateSlaDeadline = (priority) => {
  const hours = SLA_HOURS[priority]
  if (!hours) throw new Error('Invalid ticket priority')
  return new Date(Date.now() + hours * 60 * 60 * 1000)
}

const getSlaHours = (priority) => SLA_HOURS[priority] || null

module.exports = { SLA_HOURS, calculateSlaDeadline, getSlaHours }
