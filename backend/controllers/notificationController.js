const notificationModel = require('../models/notificationModel')

const getNotifications = async (req, res, next) => {
  try {
    res.json(await notificationModel.getUserNotifications(req.user.id))
  } catch (error) { next(error) }
}

const getUnreadCount = async (req, res, next) => {
  try {
    res.json({ count: await notificationModel.getUnreadCount(req.user.id) })
  } catch (error) { next(error) }
}

const markNotificationRead = async (req, res, next) => {
  try {
    const updated = await notificationModel.markAsRead(req.params.id, req.user.id)
    if (!updated) return res.status(404).json({ message: 'Notification not found' })
    res.json({ message: 'Notification marked as read' })
  } catch (error) { next(error) }
}

module.exports = { getNotifications, getUnreadCount, markNotificationRead }
