const express = require('express')
const { 
  getPosts, 
  getPostById, 
  createPost, 
  updatePost, 
  deletePost, 
  likePost, 
  unlikePost,
  sharePost,
  tipPost,
  getTrendingPosts,
  searchPosts,
  getPostsByHashtag,
  getPostsByUser
} = require('../controllers/postController')
const { protect } = require('../middleware/auth')

const router = express.Router()

// Public routes
router.get('/', getPosts)
router.get('/trending', getTrendingPosts)
router.get('/search', searchPosts)
router.get('/hashtag/:hashtag', getPostsByHashtag)
router.get('/user/:userId', getPostsByUser)
router.get('/:id', getPostById)

// Protected routes
router.post('/', protect, createPost)
router.put('/:id', protect, updatePost)
router.delete('/:id', protect, deletePost)
router.post('/:id/like', protect, likePost)
router.delete('/:id/like', protect, unlikePost)
router.post('/:id/share', protect, sharePost)
router.post('/:id/tip', protect, tipPost)

module.exports = router
