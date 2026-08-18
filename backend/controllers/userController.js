const userModel = require('../models/userModel')
const auditModel = require('../models/auditModel')

const parseId = (value) => /^\d+$/.test(String(value)) ? Number(value) : null
const validRoles = ['USER', 'AGENT', 'ADMIN']

const getUsers = async (_req, res, next) => {
  try { res.json(await userModel.getAllUsers()) } catch (error) { next(error) }
}

const getUser = async (req, res, next) => {
  try {
    const id = parseId(req.params.id)
    if (!id) return res.status(400).json({ message: 'Invalid user id' })
    const user = await userModel.getUserById(id)
    if (!user) return res.status(404).json({ message: 'User not found' })
    user.recent_activity = await userModel.getRecentActivity(id)
    res.json(user)
  } catch (error) { next(error) }
}

const updateRole = async (req, res, next) => {
  try {
    const id = parseId(req.params.id)
    const role = String(req.body.role || '').trim().toUpperCase()
    if (!id) return res.status(400).json({ message: 'Invalid user id' })
    if (!validRoles.includes(role)) return res.status(400).json({ message: 'Invalid role' })
    if (id === Number(req.user.id)) return res.status(400).json({ message: 'You cannot change your own role' })
    const target = await userModel.getUserById(id)
    if (!target) return res.status(404).json({ message: 'User not found' })
    if (target.role === role) return res.status(400).json({ message: 'User already has this role' })
    if (target.role === 'ADMIN' && role !== 'ADMIN' && await userModel.countActiveAdmins(id) === 0) {
      return res.status(400).json({ message: 'The last active Admin cannot be removed' })
    }
    await userModel.updateRole(id, role)
    await auditModel.createAuditLog({ userId: req.user.id, action: 'USER_ROLE_CHANGED', entityType: 'USER', entityId: id, description: `${target.name} role changed from ${target.role} to ${role}` })
    res.json({ message: 'User role updated successfully' })
  } catch (error) { next(error) }
}

const updateStatus = async (req, res, next) => {
  try {
    const id = parseId(req.params.id)
    const { isActive } = req.body
    if (!id) return res.status(400).json({ message: 'Invalid user id' })
    if (typeof isActive !== 'boolean') return res.status(400).json({ message: 'isActive must be boolean' })
    if (id === Number(req.user.id)) return res.status(400).json({ message: 'You cannot deactivate yourself' })
    const target = await userModel.getUserById(id)
    if (!target) return res.status(404).json({ message: 'User not found' })
    if (Boolean(target.is_active) === isActive) return res.status(400).json({ message: `User is already ${isActive ? 'active' : 'inactive'}` })
    if (target.role === 'ADMIN' && !isActive && await userModel.countActiveAdmins(id) === 0) {
      return res.status(400).json({ message: 'The last active Admin cannot be deactivated' })
    }
    await userModel.updateStatus(id, isActive)
    await auditModel.createAuditLog({ userId: req.user.id, action: isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED', entityType: 'USER', entityId: id, description: `${target.name} account ${isActive ? 'activated' : 'deactivated'}` })
    res.json({ message: 'User status updated successfully' })
  } catch (error) { next(error) }
}

module.exports = { getUsers, getUser, updateRole, updateStatus }
