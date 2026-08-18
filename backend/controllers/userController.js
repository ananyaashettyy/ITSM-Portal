const userModel = require('../models/userModel')

const getAllUsers = async (_req, res, next) => {
  try { res.json(await userModel.getAllUsers()) } catch (error) { next(error) }
}

const getUsers = getAllUsers

const getUserById = async (req, res, next) => {
  try {
    const user = await userModel.getUserById(req.params.id)
    if (!user) return res.status(404).json({ message: 'User not found' })
    res.json(user)
  } catch (error) { next(error) }
}

module.exports = { getUsers, getAllUsers, getUserById }
