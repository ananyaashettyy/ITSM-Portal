const ticketModel = require('../models/ticketModel')
const userModel = require('../models/userModel')
const ticketHistoryModel = require('../models/ticketHistoryModel')
const notificationModel = require('../models/notificationModel')
const auditModel = require('../models/auditModel')
const { calculateSlaDeadline } = require('../utils/sla')
const { getSlaStatus } = require('../utils/slaStatus')
const { getRemainingTime } = require('../utils/slaTime')
const { canTransition } = require('../utils/workflow')
const { canChangeToStatus } = require('../utils/workflowPermissions')

const STATUSES = ['OPEN', 'TRIAGED', 'ASSIGNED', 'IN_PROGRESS', 'NEEDS_INFORMATION', 'RESOLVED', 'CLOSED']
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
const CATEGORIES = ['NETWORK', 'HARDWARE', 'SOFTWARE', 'ACCESS', 'OTHER']

const normalizeStatus = (status) => String(status || '').trim().toUpperCase().replace(/\s+/g, '_')
const parseId = (value) => (/^\d+$/.test(String(value)) ? Number(value) : null)
const withSla = (ticket) => ticket ? {
  ...ticket,
  sla_status: getSlaStatus(ticket.sla_deadline, ticket.status),
  sla_remaining: getRemainingTime(ticket.sla_deadline),
} : ticket

const createTicket = async (req, res, next) => {
  try {
    const title = String(req.body.title || '').trim()
    const description = String(req.body.description || '').trim()
    const category = String(req.body.category || '').trim().toUpperCase()
    const priority = String(req.body.priority || 'MEDIUM').trim().toUpperCase()
    const requester_id = parseId(req.user.role === 'USER' ? req.user.id : (req.body.requester_id || req.user.id))
    if (!title || title.length > 255) return res.status(400).json({ message: 'Ticket title is required and must be 255 characters or fewer' })
    if (!description || description.length > 10000) return res.status(400).json({ message: 'Ticket description is required and must be 10,000 characters or fewer' })
    if (!CATEGORIES.includes(category)) return res.status(400).json({ message: 'Invalid ticket category' })
    if (!PRIORITIES.includes(priority)) return res.status(400).json({ message: 'Invalid priority' })
    if (!requester_id) return res.status(400).json({ message: 'Requester id must be numeric' })
    const requester = await userModel.getUserById(requester_id)
    if (!requester) return res.status(400).json({ message: 'Requester does not exist' })
    const slaDeadline = calculateSlaDeadline(priority)
    const id = await ticketModel.createTicket({ title, description, category, priority, requester_id, sla_deadline: slaDeadline })
    await ticketHistoryModel.addHistory({ ticketId: id, eventType: 'CREATED', newStatus: 'OPEN', changedBy: requester_id, comment: 'Ticket created' })
    res.status(201).json({ message: 'Ticket created successfully', ticket: withSla(await ticketModel.getTicketById(id)) })
  } catch (error) { next(error) }
}

const getTicketsForUser = async (req, res, next) => {
  try {
    const allowedStatuses = new Set(STATUSES)
    const allowedPriorities = new Set(PRIORITIES)
    const allowedCategories = new Set(CATEGORIES)
    const search = String(req.query.search || '').trim().slice(0, 100)
    const status = String(req.query.status || '').trim().toUpperCase()
    const priority = String(req.query.priority || '').trim().toUpperCase()
    const category = String(req.query.category || '').trim().toUpperCase()
    const assignment = String(req.query.assignment || '').trim().toLowerCase()
    const assignmentId = parseId(req.query.assigned_to || req.query.assignment)
    const sort = String(req.query.sort || 'newest').trim().toLowerCase()
    const page = Math.max(1, Math.min(10000, Number.parseInt(req.query.page, 10) || 1))
    const limit = Math.max(1, Math.min(100, Number.parseInt(req.query.limit, 10) || 10))
    if (status && !allowedStatuses.has(status)) return res.status(400).json({ message: 'Invalid status filter' })
    if (priority && !allowedPriorities.has(priority)) return res.status(400).json({ message: 'Invalid priority filter' })
    if (category && !allowedCategories.has(category)) return res.status(400).json({ message: 'Invalid category filter' })
    if (assignment && !['assigned', 'unassigned'].includes(assignment) && !assignmentId) return res.status(400).json({ message: 'Invalid assignment filter' })
    if (req.user.role !== 'ADMIN' && assignmentId) return res.status(403).json({ message: 'Only Admin users can filter by agent' })
    if (!['newest', 'oldest', 'priority', 'sla'].includes(sort)) return res.status(400).json({ message: 'Invalid sort option' })
    const result = await ticketModel.getTicketsForUser(req.user, {
      search, status, priority, category,
      assignment: ['assigned', 'unassigned'].includes(assignment) ? assignment : '',
      assignmentId: req.user.role === 'ADMIN' ? assignmentId : null,
      sort, limit, offset: (page - 1) * limit,
    })
    const totalPages = Math.max(1, Math.ceil(result.total / limit))
    res.json({ tickets: result.rows.map(withSla), page, limit, total: result.total, totalPages, summary: result.summary })
  } catch (error) { next(error) }
}

const getTicketById = async (req, res, next) => {
  try {
    const id = parseId(req.params.id)
    if (!id) return res.status(400).json({ message: 'Invalid ticket id' })
    const ticket = await ticketModel.getTicketForUser(id, req.user)
    if (!ticket) return res.status(404).json({ message: 'Ticket not found or access denied' })
    res.json(withSla(ticket))
  } catch (error) { next(error) }
}

const updateTicketStatus = async (req, res, next) => {
  try {
    const status = normalizeStatus(req.body.status)
    if (!STATUSES.includes(status)) return res.status(400).json({ message: 'Invalid status' })
    const id = parseId(req.params.id)
    if (!id) return res.status(400).json({ message: 'Invalid ticket id' })
    const current = await ticketModel.getTicketForUser(id, req.user)
    if (!current) return res.status(404).json({ message: 'Ticket not found' })
    if (current.status === status) return res.status(400).json({ message: 'Ticket is already in this status' })
    if (!canTransition(current.status, status)) return res.status(400).json({ message: `Invalid workflow transition: ${current.status} -> ${status}` })
    if (!canChangeToStatus(req.user.role, status)) return res.status(403).json({ message: `Role ${req.user.role} cannot change tickets to ${status}` })
    const comment = String(req.body.comment || '').trim()
    if (comment.length > 2000) return res.status(400).json({ message: 'Workflow comments must be 2,000 characters or fewer' })
    if (status === 'RESOLVED' && !comment) return res.status(400).json({ message: 'Resolution details are required' })
    const affectedRows = await ticketModel.updateTicketStatus(id, status)
    if (!affectedRows) return res.status(404).json({ message: 'Ticket not found' })
    await ticketHistoryModel.addHistory({ ticketId: id, eventType: status === 'RESOLVED' ? 'RESOLUTION' : 'STATUS_CHANGE', oldStatus: current.status, newStatus: status, changedBy: req.user.id, comment: comment || `Status changed from ${current.status} to ${status}` })
    await auditModel.createAuditLog({ userId: req.user.id, action: 'TICKET_STATUS_CHANGED', entityType: 'TICKET', entityId: id, description: `Ticket status changed from ${current.status} to ${status}` })
    await notificationModel.createNotification({
      userId: current.requester_id,
      ticketId: id,
      type: 'STATUS_CHANGED',
      title: 'Ticket Status Updated',
      message: `Your ticket #${id} changed from ${current.status} to ${status}.`,
    })
    if (status === 'RESOLVED') {
      await notificationModel.createNotification({
        userId: current.requester_id,
        ticketId: id,
        type: 'TICKET_RESOLVED',
        title: 'Ticket Resolved',
        message: `Your ticket #${id} has been resolved.`,
      })
    }
    res.json({ message: 'Ticket status updated successfully', ticket: withSla(await ticketModel.getTicketById(id)) })
  } catch (error) { next(error) }
}

const updateTicketPriority = async (req, res, next) => {
  try {
    const priority = String(req.body.priority || '').trim().toUpperCase()
    if (!PRIORITIES.includes(priority)) return res.status(400).json({ message: 'Invalid priority' })
    const id = parseId(req.params.id)
    if (!id) return res.status(400).json({ message: 'Invalid ticket id' })
    const current = await ticketModel.getTicketForUser(id, req.user)
    if (!current) return res.status(404).json({ message: 'Ticket not found' })
    if (current.priority === priority) return res.status(400).json({ message: 'Ticket is already at this priority' })
    const slaDeadline = calculateSlaDeadline(priority)
    const affectedRows = await ticketModel.updateTicketPriority(id, priority, slaDeadline)
    if (!affectedRows) return res.status(404).json({ message: 'Ticket not found' })
    await ticketHistoryModel.addHistory({ ticketId: id, eventType: 'PRIORITY_CHANGE', oldStatus: current.priority, newStatus: priority, changedBy: req.user.id, comment: `Priority changed from ${current.priority} to ${priority}; SLA recalculated` })
    await auditModel.createAuditLog({ userId: req.user.id, action: 'TICKET_PRIORITY_CHANGED', entityType: 'TICKET', entityId: id, description: `Ticket priority changed from ${current.priority} to ${priority}` })
    res.json({ message: 'Priority and SLA updated successfully', ticket: withSla(await ticketModel.getTicketById(id)) })
  } catch (error) { next(error) }
}

const assignTicket = async (req, res, next) => {
  try {
    const assignedTo = parseId(req.body.assigned_to)
    if (!assignedTo) return res.status(400).json({ message: 'assigned_to is required and must be a numeric user id' })
    const id = parseId(req.params.id)
    if (!id) return res.status(400).json({ message: 'Invalid ticket id' })
    const current = await ticketModel.getTicketForUser(id, req.user)
    if (!current) return res.status(404).json({ message: 'Ticket not found' })
    if (!['TRIAGED', 'ASSIGNED'].includes(current.status)) return res.status(400).json({ message: `Cannot assign a ticket from ${current.status}` })
    const assignee = await userModel.getUserById(assignedTo)
    if (!assignee || assignee.role !== 'AGENT') return res.status(400).json({ message: 'Assignee must be an existing support agent' })
    const comment = String(req.body.comment || '').trim()
    if (comment.length > 2000) return res.status(400).json({ message: 'Assignment comments must be 2,000 characters or fewer' })
    await ticketModel.assignTicket(id, assignedTo)
    await ticketHistoryModel.addHistory({ ticketId: id, eventType: 'ASSIGNMENT', oldStatus: current.status, newStatus: 'ASSIGNED', changedBy: req.user.id, comment: comment || `Ticket assigned to agent ${assignee.name}` })
    await auditModel.createAuditLog({ userId: req.user.id, action: 'TICKET_ASSIGNED', entityType: 'TICKET', entityId: id, description: `Ticket assigned to ${assignee.name}` })
    await notificationModel.createNotification({
      userId: assignedTo,
      ticketId: id,
      type: 'TICKET_ASSIGNED',
      title: 'New Ticket Assigned',
      message: `Ticket #${id} has been assigned to you.`,
    })
    res.json({ message: 'Ticket assigned successfully', ticket: withSla(await ticketModel.getTicketById(id)) })
  } catch (error) { next(error) }
}

const addTicketComment = async (req, res, next) => {
  try {
    const id = parseId(req.params.id)
    const comment = String(req.body.comment || '').trim()
    if (!id) return res.status(400).json({ message: 'Invalid ticket id' })
    if (!comment || comment.length > 2000) return res.status(400).json({ message: 'Comment is required and must be 2,000 characters or fewer' })
    const ticket = await ticketModel.getTicketForUser(id, req.user)
    if (!ticket) return res.status(404).json({ message: 'Ticket not found or access denied' })
    await ticketHistoryModel.addHistory({ ticketId: id, eventType: 'COMMENT', oldStatus: ticket.status, newStatus: ticket.status, changedBy: req.user.id, comment })
    await auditModel.createAuditLog({ userId: req.user.id, action: 'TICKET_COMMENT_ADDED', entityType: 'TICKET', entityId: id, description: `Comment added to ticket #${id}` })
    res.status(201).json({ message: 'Comment added successfully' })
  } catch (error) { next(error) }
}

const getTicketHistory = async (req, res, next) => {
  try {
    const id = parseId(req.params.id)
    const ticket = id ? await ticketModel.getTicketForUser(id, req.user) : null
    if (!ticket) return res.status(404).json({ message: 'Ticket not found or access denied' })
    res.json(await ticketHistoryModel.getTicketHistory(id))
  } catch (error) { next(error) }
}

module.exports = { createTicket, getTicketsForUser, getTicketById, updateTicketStatus, updateTicketPriority, assignTicket, addTicketComment, getTicketHistory }
