const express = require('express')
const { 
  getComments, 
  getCommentById, 
  createComment, 
  updateComment, 
  deleteComment, 
  likeComment, 
  unlikeComment,
  getReplies
} = require('../controllers/commentController')
const { protect } = require('../middleware/auth')

const router = express.Router()

// Public routes
router.get('/post/:postId', getComments)
router.get('/:id', getCommentById)
router.get('/:id/replies', getReplies)

// Protected routes
router.post('/', protect, createComment)
router.put('/:id', protect, updateComment)
router.delete('/:id', protect, deleteComment)
router.post('/:id/like', protect, likeComment)
router.delete('/:id/like', protect, unlikeComment)

module.exports = router
