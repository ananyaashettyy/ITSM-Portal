const getRemainingTime = (slaDeadline) => {
  if (!slaDeadline) return null
  const difference = new Date(slaDeadline).getTime() - Date.now()
  if (difference <= 0) return { breached: true, totalMinutes: 0, hours: 0, minutes: 0 }
  const totalMinutes = Math.floor(difference / (1000 * 60))
  return { breached: false, totalMinutes, hours: Math.floor(totalMinutes / 60), minutes: totalMinutes % 60 }
}

module.exports = { getRemainingTime }
