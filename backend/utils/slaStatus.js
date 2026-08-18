const getSlaStatus = (slaDeadline, ticketStatus) => {
  if (ticketStatus === 'RESOLVED' || ticketStatus === 'CLOSED') return 'COMPLETED'
  if (!slaDeadline) return 'NO_SLA'
  const remainingMs = new Date(slaDeadline).getTime() - Date.now()
  if (remainingMs <= 0) return 'BREACHED'
  return Math.floor(remainingMs / (1000 * 60)) <= 60 ? 'AT_RISK' : 'WITHIN_SLA'
}

module.exports = { getSlaStatus }
