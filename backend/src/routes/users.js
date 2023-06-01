const express = require('express')
const { 
  getUsers, 
  getUserById, 
  followUser, 
  unfollowUser, 
  getFollowers, 
  getFollowing,
  searchUsers,
  getTopUsers
} = require('../controllers/userController')
const { protect } = require('../middleware/auth')

const router = express.Router()

// Public routes
router.get('/', getUsers)
router.get('/search', searchUsers)
router.get('/top', getTopUsers)
router.get('/:id', getUserById)

// Protected routes
router.post('/:id/follow', protect, followUser)
router.delete('/:id/follow', protect, unfollowUser)
router.get('/:id/followers', getFollowers)
router.get('/:id/following', getFollowing)

module.exports = router
