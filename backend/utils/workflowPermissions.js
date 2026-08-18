const STATUS_PERMISSIONS = {
  TRIAGED: ['AGENT', 'ADMIN'],
  ASSIGNED: ['ADMIN'],
  IN_PROGRESS: ['AGENT', 'ADMIN'],
  NEEDS_INFORMATION: ['AGENT', 'ADMIN'],
  RESOLVED: ['AGENT', 'ADMIN'],
  CLOSED: ['ADMIN'],
}

const canChangeToStatus = (role, status) => STATUS_PERMISSIONS[status]?.includes(role) || false

module.exports = { STATUS_PERMISSIONS, canChangeToStatus }
