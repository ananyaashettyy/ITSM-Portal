const statusLabels = { OPEN: 'Open', TRIAGED: 'Triaged', ASSIGNED: 'Assigned', IN_PROGRESS: 'In progress', NEEDS_INFORMATION: 'Needs information', RESOLVED: 'Resolved', CLOSED: 'Closed' }
const priorityLabels = { LOW: 'Low', MEDIUM: 'Medium', HIGH: 'High', CRITICAL: 'Critical' }

export const formatStatus = (status) => statusLabels[status] || status
export const formatPriority = (priority) => priorityLabels[priority] || priority
export const formatSlaRemaining = (status, remaining) => {
  if (status === 'COMPLETED') return 'Completed'
  if (status === 'BREACHED' || remaining?.breached) return 'Breached'
  if (status === 'NO_SLA' || !remaining) return 'Not set'
  return `${remaining.hours}h ${remaining.minutes}m left`
}
export const getSlaClass = (status) => ({ BREACHED: 'sla-breached', AT_RISK: 'sla-risk', COMPLETED: 'sla-completed', WITHIN_SLA: 'sla-within', NO_SLA: 'sla-none' }[status] || 'sla-none')
