const WORKFLOW = {
  OPEN: ['TRIAGED'],
  TRIAGED: ['ASSIGNED'],
  ASSIGNED: ['IN_PROGRESS'],
  IN_PROGRESS: ['NEEDS_INFORMATION', 'RESOLVED'],
  NEEDS_INFORMATION: ['IN_PROGRESS'],
  RESOLVED: ['CLOSED'],
  CLOSED: [],
}

const canTransition = (from, to) => WORKFLOW[from]?.includes(to) || false

module.exports = { WORKFLOW, canTransition }
